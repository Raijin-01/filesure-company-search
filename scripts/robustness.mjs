import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseCompanies } from '../src/data/companies.ts'
import { createSearch } from '../src/search/search.ts'
import { unrelated } from '../src/search/scenarios.ts'

const companies = parseCompanies(readFileSync(new URL('../data/companies.csv', import.meta.url), 'utf8'))
const search = createSearch(companies, Number(process.argv[2] ?? 0.30))
const suites = new Map()
const owners = new Map()

// Independent ambiguity check across both sources, including abbreviated aliases.
function canonical(name) {
  return name.toLowerCase().replace(/[()]/g, '').replace(/ pvt ltd$/, ' private limited')
}

function add(groups, label, id) {
  if (!groups.has(label)) groups.set(label, new Set())
  groups.get(label).add(id)
}

function record(suite, original, query, id) {
  query = query.toLowerCase()
  assert.notEqual(query, original.toLowerCase())
  if (!suites.has(suite)) suites.set(suite, new Map())
  const groups = suites.get(suite)
  if (!groups.has(query)) groups.set(query, { ids: new Set(), sources: new Set() })
  const item = groups.get(query)
  item.ids.add(id)
  item.sources.add(canonical(original))
}

function mutations(name, id, historical) {
  const first = name.split(' ')[0]
  for (let i = 0; i < first.length; i++) {
    const before = name.slice(0, i)
    const after = name.slice(i + 1)
    const emit = (kind, query) => record(historical ? 'Historical' : kind, name, query, id)
    emit('Delete', before + after)
    emit('Substitute', before + (first[i].toLowerCase() === 'x' ? 'z' : 'x') + after)
    if (i + 1 < first.length && first[i].toLowerCase() !== first[i + 1].toLowerCase()) {
      emit('Transpose', before + after[0] + first[i] + after.slice(1))
    }
  }
}

const similar = new Map()
for (const { companyNumber: id, name, oldName } of companies) {
  add(owners, canonical(name), id)
  mutations(name, id, false)
  if (oldName) {
    add(owners, canonical(oldName), id)
    mutations(oldName, id, true)
  }
  record('Limted', name, name.replace(/Limited$/, 'Limted'), id)
  record('Ldt', name, name.replace(/Private Limited$/, 'Pvt Ldt').replace(/Limited$/, 'Ldt'), id)
  if (id.at(-1) !== id.at(-2)) {
    record('CIN swap', id, id.slice(0, -2) + id.at(-1) + id.at(-2), id)
  }
  add(similar, name.split(' ').slice(0, 2).join(' '), id)
}

const families = new Map()
for (const [query, ids] of similar) {
  if (ids.size > 1) families.set(query, { ids, sources: new Set() })
}
suites.set('Similar', families)

for (const [suite, queries] of suites) {
  let singles = 0, first = 0, total = 0, five = 0, full = 0
  const covered = new Set()
  for (const [query, { ids, sources }] of queries) {
    const results = search(query).map(hit => hit.company.companyNumber)
    assert.equal(new Set(results).size, results.length)
    const [source] = sources
    if (ids.size === 1 && (suite === 'CIN swap' || owners.get(source)?.size === 1)) {
      singles++
      if (ids.has(results[0])) first++
    }
    for (const id of ids) {
      covered.add(id)
      total++
      const rank = results.indexOf(id)
      if (rank >= 0) full++
      if (rank >= 0 && rank < 5) five++
    }
  }
  console.log(suite, { records: covered.size, queries: queries.size,
    top1: singles ? first + '/' + singles : 'n/a', top5: five + '/' + total, full: full + '/' + total })
}

const negatives = [...unrelated, 'hand', 'ware', 'care', 'line', 'peak', 'train', 'home',
  'Girnar Planet', 'Girnar Infra Lot', 'Devgiri Agro Land', 'Manthan Logistics Lab',
  'Devgiri Agro Private Lifted', 'Ldt', 'Private Limted', 'Zzzzzz Pvt Ldt',
  'Private Space Limited', 'U68945UP1997PTC109799', 'Grinder Infra']
const falseHits = negatives.map(q => [q, search(q).length]).filter(([, count]) => count)
console.log('Negative queries', negatives.length, 'false hits', falseHits)
for (const q of ['Grinar Infra', 'Ginrar Infra', 'ashodeep Agro Private Limited', 'anthan Logistics Private Limited']) {
  console.log(q, search(q).length)
}
