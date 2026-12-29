import { expect, test } from 'vitest'
import { loadCompanies } from '../data/companies'
import { createSearch } from './search'

const companies = await loadCompanies()
const search = createSearch(companies)
const ids = (query: string) => search(query).map(hit => hit.company.companyNumber)

test.each(['Private Limted', 'Pvt Ldt', 'Privte Limited', 'Ptv Ltd'])(
  'repairs terminal %s without losing alternatives', suffix => {
    const results = search('Devgiri Agro ' + suffix)
    expect(results.map(hit => hit.company.companyNumber)).toEqual(ids('Devgiri Agro Private Limited'))
    expect(results.every(hit => hit.approximate)).toBe(true)
  },
)

test.each(['Ldt', 'Private Limted', 'Devgiri Agro Land', 'Girnar Infra Lot',
  'Devgiri Agro Private Lifted', 'Girder Infra', 'Devgiri Limted Agro', 'Zzzzzz Pvt Ldt'])(
  'keeps unrelated words significant: %s', query => expect(search(query)).toEqual([]),
)

test('every registered name survives a missing i in Limited', () => {
  const missed = companies.filter(c => !ids(c.name.replace(/Limited$/, 'Limted')).includes(c.companyNumber))
  expect(missed.length).toBe(0)
})

test('all changed final CIN pairs are approximate and distinct from exact hits', () => {
  let changed = 0
  let recovered = 0
  for (const { companyNumber: id } of companies) {
    if (id.at(-1) === id.at(-2)) continue
    changed++
    const swapped = id.slice(0, -2) + id.at(-1) + id.at(-2)
    if (search(swapped).some(hit => hit.company.companyNumber === id
      && hit.kind === 'suggestion' && hit.approximate)) recovered++
  }
  expect(changed).toBe(540)
  expect(recovered).toBe(changed)
})

test('CIN swaps respect filters and the one-edit bound', () => {
  expect(ids('U68945UP1997PTC109772')).toEqual(['U68945UP1997PTC109727'])
  expect(ids('U68945PU1997PTC109727')).toEqual(['U68945UP1997PTC109727'])
  expect(search('U68945UP1997PTC109772', { state: 'Delhi' })).toEqual([])
  expect(search('U68945PU1997PTC109772')).toEqual([])
})

test.each(['Grinar Infra', 'Ginrar Infra'])('short transposition %s', query => {
  expect(ids(query)).toEqual(ids('Girnar Infra'))
  expect(search(query).every(hit => hit.kind === 'fuzzy' && hit.approximate)).toBe(true)
})

test.each([
  ['ashodeep Agro Private Limited', 'Yashodeep Agro'],
  ['anthan Logistics Private Limited', 'Manthan Logistics'],
])('preserves all seven CINs and favors the requested form for %s', (query, prefix) => {
  const expected = companies.filter(c => c.name.startsWith(prefix + ' '))
  expect(expected).toHaveLength(7)
  const results = search(query)
  expect(results.map(hit => hit.company.companyNumber).sort()).toEqual(expected.map(c => c.companyNumber).sort())
  const exactForm = prefix + ' Private Limited'
  const count = expected.filter(c => c.name === exactForm).length
  expect(results.slice(0, count).every(hit => hit.matchedValue === exactForm)).toBe(true)
})

test('a transposed former name keeps the original alias', () => {
  expect(search('Eevrline Foods Pvt Ldt')[0]).toMatchObject({
    field: 'oldName', matchedValue: 'Everline Foods Pvt Ltd', approximate: true,
  })
})

test.each(['name', 'oldName'] as const)('recovers second-word deletions in %s', field => {
  let misses = 0
  for (const company of companies) {
    const name = company[field]
    if (!name) continue
    const [first, second, ...rest] = name.split(' ')
    for (let i = 0; i < second.length; i++) {
      const shortened = second.slice(0, i) + second.slice(i + 1)
      if (!ids([first, shortened, ...rest].join(' ')).includes(company.companyNumber)) misses++
    }
  }
  expect(misses).toBe(0)
})

test.each(['Devgiri Ago', 'Devgiri Aro', 'Gro Devgiri'])('one missing letter with context: %s', query => {
  expect(ids(query).sort()).toEqual(ids('Devgiri Agro').sort())
  expect(search(query).every(hit => hit.kind === 'fuzzy' && hit.approximate)).toBe(true)
})

test('short deletion matches are generic and preserve historical attribution', () => {
  const custom = createSearch([{ ...companies[0], name: 'Delta Labs Limited', oldName: null }])
  expect(custom('Delta Lbs')).toHaveLength(1)
  expect(search('Parvatiya Aro Pvt Ltd')).toContainEqual(expect.objectContaining({
    field: 'oldName', matchedValue: 'Parvatiya Agro Pvt Ltd', approximate: true,
  }))
})

test.each(['Ago', 'Aro', 'Gro', 'Ago Pvt Ltd', 'Agro Ago', 'Devgrii Ago', 'Devgiri Axo', 'Girnar Nfr', 'Devgiri Agx'])(
  'no short fuzzy match without exact context and a single deletion: %s',
  query => expect(search(query)).toEqual([]),
)
