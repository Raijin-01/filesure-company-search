import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import Papa from 'papaparse'
import { columns, issues } from '../src/data/profile.ts'

const bytes = readFileSync(new URL('../data/companies.csv', import.meta.url))
const source = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
console.log({
  sha256: createHash('sha256').update(bytes).digest('hex'),
  bom: bytes.subarray(0, 3).toString('hex') === 'efbbbf',
  quotes: source.includes('"'),
})
// Remove only the final line ending so interior blank records remain visible.
const { data, errors } = Papa.parse(source.replace(/\r?\n$/, ''), { delimiter: ',' })
if (errors.length) throw new Error(JSON.stringify(errors))
const header = data.shift()
if (JSON.stringify(header) !== JSON.stringify(columns)) throw new Error('Unexpected header ' + header)

const db = new DatabaseSync(':memory:')
db.exec('CREATE TABLE companies (' + columns.map(c => c + ' TEXT').join(',') + ') STRICT')
const insert = db.prepare('INSERT INTO companies VALUES (?,?,?,?,?,?,?)')
const missing = Object.fromEntries(columns.map(c => [c, 0]))
const malformed = []
for (const [index, fields] of data.entries()) {
  if (fields.length !== columns.length) {
    malformed.push([index + 2, 'width', fields.length])
    continue
  }
  const row = Object.fromEntries(columns.map((c, i) => [c, fields[i]]))
  for (const c of columns) if (!row[c].trim()) missing[c]++
  const problems = issues(row)
  if (problems.length) malformed.push([index + 2, ...problems])
  insert.run(...fields)
}
console.log({ records: data.length, missing, malformed })
if (malformed.length || data.length !== 600) process.exitCode = 1

// Compare increasingly lossy grouping hypotheses. No query scoring or indexing.
db.function('fold', s => s.toLowerCase().replace(/[()]/g, ' ').trim().replace(/\s+/g, ' ')
  .replace(/ pvt ltd$/, ' private limited'))
db.function('suffix', s => s.match(/\b(Private Limited|Pvt Ltd|Limited)$/)?.[0] ?? 'other')
db.function('marks', s => [...new Set(s.replace(/[a-zA-Z0-9 ]/g, ''))].join(''))
db.function('spacing', s => Number(s !== s.trim() || /\s{2,}/.test(s)))
db.exec("CREATE VIEW names AS SELECT *, fold(name) AS folded, fold(old_name) AS former FROM companies")

function report(label, sql) {
  console.log(label)
  for (const row of db.prepare(sql).all()) console.log(JSON.stringify(row))
}
report('Ranges', `
  SELECT min(incorporated), max(incorporated), min(CAST(paid_up_capital_inr AS INTEGER)),
         max(CAST(paid_up_capital_inr AS INTEGER)), max(length(name)), max(length(old_name))
  FROM companies`)
for (const field of ['state', 'status', 'substr(company_number,13,3)']) {
  report(field, `SELECT ${field} AS value, count(*) AS n FROM companies GROUP BY 1 ORDER BY 2 DESC, 1`)
}
for (const field of ['name', 'old_name']) {
  report(field, `
    SELECT suffix(${field}) AS ending, marks(${field}) AS punctuation,
           count(*) AS n, sum(spacing(${field})) AS irregular
    FROM companies WHERE ${field} <> '' GROUP BY 1,2 ORDER BY 1,2`)
}
const groups = {
  company_number: 'company_number',
  name: 'name',
  triple: 'name,state,status',
  old_name: 'old_name',
  folded: 'folded',
  withoutSuffix: "replace(replace(folded,' private limited',''),' limited','')",
}
for (const [label, key] of Object.entries(groups)) {
  const where = label === 'old_name' ? "WHERE old_name <> ''" : ''
  const grouped = `FROM names ${where} GROUP BY ${key}`
  report(label, `
    SELECT count(*) AS distinctKeys, sum(n>1) AS repeated,
           sum(iif(n>1,n,0)) AS involved, max(n) AS largest
    FROM (SELECT count(*) AS n ${grouped})`)
  report('Examples', `
    SELECT ${key}, group_concat(company_number) AS ids ${grouped}
    HAVING count(*)>1 ORDER BY count(*) DESC,1 LIMIT 2`)
}
for (const [past, current] of [['old_name', 'name'], ['former', 'folded']]) {
  const join = `FROM names a JOIN names b ON a.${past}=b.${current}
                WHERE a.company_number<>b.company_number`
  report(past + ' overlaps', `
    SELECT count(DISTINCT a.${past}) AS keys, count(DISTINCT a.company_number) AS historical,
           count(DISTINCT b.company_number) AS current, count(*) AS pairs ${join}`)
  report('Examples', `
    SELECT a.company_number,a.old_name,b.company_number AS current_id,b.name
    ${join} ORDER BY a.company_number,b.company_number LIMIT 3`)
}
report('Same record', 'SELECT count(*) AS selfMatches FROM names WHERE former=folded')
report('Formatting collisions', `
  SELECT group_concat(name || ' [' || company_number || ']') AS variants
  FROM names GROUP BY folded HAVING count(DISTINCT name)>1 ORDER BY folded LIMIT 3`)
db.close()
