import { readFileSync } from 'node:fs'
import { parseCompanies } from '../src/data/companies.ts'
import { createSearch, defaultThreshold } from '../src/search/search.ts'
import { targets, unrelated, emptyResults } from '../src/search/scenarios.ts'

const companies = parseCompanies(readFileSync(new URL('../data/companies.csv', import.meta.url), 'utf8'))
const probes = [...targets, ...unrelated.map(query => ({ query }))]
console.log(process.version, process.platform, process.arch, companies.length, 'records')

function evaluate(threshold) {
  const search = createSearch(companies, threshold)
  let top1 = 0, singles = 0, found = 0, relevant = 0
  const misses = []
  for (const { query, expected, filters } of targets) {
    const ids = search(query, filters).slice(0, 5).map(r => r.company.companyNumber)
    if (expected.length === 1) {
      singles++
      if (expected[0] === ids[0]) top1++
    }
    const missing = expected.filter(id => !ids.includes(id))
    if (missing.length) misses.push(query)
    relevant += expected.length
    found += expected.length - missing.length
  }
  const falseHits = unrelated.map(query => [query, search(query).length]).filter(([, n]) => n)
  console.log({
    threshold, top1, singles, found, relevant, misses, falseHits,
    falseRows: falseHits.reduce((sum, [, n]) => sum + n, 0),
  })
}

for (const threshold of [0.15, 0.2, 0.25, 0.3, 0.35, 0.4]) evaluate(threshold)

function summarize(samples) {
  samples.sort((a, b) => a - b)
  const percentile = p => samples[Math.ceil(samples.length * p) - 1].toFixed(4)
  return { n: samples.length, medianMs: percentile(0.5), p95Ms: percentile(0.95) }
}

const builds = []
for (let i = 0; i < 110; i++) {
  const start = performance.now()
  createSearch(companies)
  if (i >= 10) builds.push(performance.now() - start)
}
const search = createSearch(companies)
const times = []
for (let i = 0; i < 110; i++) {
  for (const { query, filters } of probes) {
    const start = performance.now()
    search(query, filters)
    if (i >= 10) times.push(performance.now() - start)
  }
}
console.log({ defaultThreshold, builds: summarize(builds), queries: summarize(times) })
if (emptyResults.some(query => search(query).length)) throw new Error('Unexpected boundary result')
