import { expect, test } from 'vitest'
import { loadCompanies } from '../data/companies'
import { createSearch } from './search'
import { emptyResults, targets, unrelated } from './scenarios'

const companies = await loadCompanies()
const search = createSearch(companies)

test.each(targets)('$query ($filters) → $kind', ({ query, expected, kind, filters }) => {
  const results = search(query, filters)
  const ids = results.map(r => r.company.companyNumber)
  expect(ids.slice(0, 5)).toEqual(expect.arrayContaining(expected))
  if (expected.length === 1) expect(ids[0]).toBe(expected[0])
  expect(results[0].kind).toBe(kind)
  expect(new Set(ids).size).toBe(ids.length)
  for (const { company } of results) {
    if (filters.state) expect(company.state).toBe(filters.state)
    if (filters.status) expect(company.status).toBe(filters.status)
  }
})

test.each([...unrelated, ...emptyResults])('rejects negative case %#', query => {
  expect(search(query)).toHaveLength(0)
})

test.each(['', ' \t\n '])('empty query %# lists the filtered directory', query => {
  expect(search(query)).toHaveLength(600)
  expect(search(query, { state: 'Delhi', status: 'Active' })).toHaveLength(42)
})

test('filters can exclude even exact matches', () => {
  expect(search('U63241UP2023PTC100000', { status: 'Active' })).toEqual([])
  expect(search('Girnar Infra India Limited', { state: 'Delhi', status: 'Strike Off' })).toEqual([])
})

test('reports the actual source and reason for collisions', () => {
  const hits = search('Harbourly Electricals Private Limited')
  expect(hits.slice(0, 3).map(r => [r.kind, r.field, r.matchedValue])).toEqual([
    ['registered', 'name', 'Harbourly Electricals Private Limited'],
    ['historical', 'oldName', 'Harbourly Electricals Private Limited'],
    ['normalized', 'oldName', 'Harbourly Electricals Pvt Ltd'],
  ])
  expect(search('Aarohan Foods Pvt Ltd').slice(0, 4).map(r => r.kind))
    .toEqual(['historical', 'historical', 'normalized', 'normalized'])
  expect(search('QUILLON Packaging Pvt. Ltd.')[0].field).toBe('name')
  expect(search('Eevrline Foods')[0]).toMatchObject({ field: 'oldName', approximate: true })
  expect(search('U63241UP2023PTC100001')[0]).toMatchObject({ field: 'companyNumber', approximate: true })
})

test('ties are independent of CSV order', () => {
  const reversed = createSearch([...companies].reverse())
  for (const query of ['Devgiri Agro Private Limited', 'Aarohan Foods Pvt Ltd', 'Chandka Textiles']) {
    expect(reversed(query)).toEqual(search(query))
  }
})

test.each(['hand', 'ware', 'care', 'line', 'peak', 'train', 'home'])(
  'a fragment inside a much longer word is insufficient: %s', query => {
    expect(search(query)).toHaveLength(0)
  },
)

test('the final partial token can follow a reordered word', () => {
  expect(search('Infra Girn')[0].kind).toBe('tokens')
})

test('every number resolves uniquely and every exact name retains its company', () => {
  for (const company of companies) {
    const number = search(company.companyNumber)
    expect(number).toHaveLength(1)
    expect(number[0].company).toBe(company)
    expect(search(company.name).some(hit => hit.company === company && hit.kind === 'registered')).toBe(true)
    if (company.oldName) {
      expect(search(company.oldName).some(hit => hit.company === company && hit.kind === 'historical')).toBe(true)
    }
  }
})
