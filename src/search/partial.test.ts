import { expect, test } from 'vitest'
import { loadCompanies } from '../data/companies'
import { createSearch } from './search'

const search = createSearch(await loadCompanies())

test.each(['U63241-UP2023PTC100000', 'u63241 up 2023-ptc-100000'])('finds a punctuated CIN: %s', query => {
  expect(search(query).map(hit => hit.company.companyNumber)).toEqual(['U63241UP2023PTC100000'])
})

test('a single partial word matches inside a name', () => {
  const hits = search('textil')
  expect(hits.length).toBeGreaterThan(0)
  expect(hits.every(hit => hit.kind === 'tokens' && /\btextil/i.test(hit.matchedValue))).toBe(true)
})
