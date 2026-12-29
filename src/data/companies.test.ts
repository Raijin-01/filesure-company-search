import { expect, test } from 'vitest'
import csv from '../../data/companies.csv?raw'
import { loadCompanies, parseCompanies } from './companies'

test('loads once, preserving every identifier and display name', async () => {
  const companies = await loadCompanies()
  expect(await loadCompanies()).toBe(companies)
  expect(companies).toHaveLength(600)
  expect(new Set(companies.map(c => c.companyNumber)).size).toBe(600)
  expect(companies.filter(c => c.oldName)).toHaveLength(90)
  expect(companies.map(c => [c.companyNumber, c.name, c.oldName ?? ''])).toEqual(
    csv.trim().split(/\r?\n/).slice(1).map(line => line.split(',').slice(0, 3)),
  )
  expect(companies[0]).toEqual({
    companyNumber: 'U63241UP2023PTC100000', name: 'Chandika Textiles Private Limited',
    oldName: null, state: 'Uttar Pradesh', incorporated: '2023-07-22',
    status: 'Strike Off', paidUpCapitalInr: 14200000,
  })
  expect(parseCompanies(csv.replace('Chandika Textiles Private Limited', '"Chandika, Co Textiles Private Limited"'))[0].name)
    .toBe('Chandika, Co Textiles Private Limited')
})

test.each([
  ['company_number', 'number', 'header'],
  ['Chandika Textiles Private Limited', '', 'missing name'],
  ['U63241', '63241', 'number'],
  ['2023-07-22', '2023-02-30', 'date'],
  ['2023-07-22', '2022-07-22', 'year mismatch'],
  ['14200000', '-1', 'capital'],
  ['Strike Off', 'Unknown', 'status'],
  ['Strike Off,', 'Strike Off', 'seven fields'],
  ['U68945UP1997PTC109727', 'U28346DL1997PTC181789', 'duplicate'],
  ['Chandika', '"Chandika', 'parse error'],
  ['Chandika', '\nChandika', '600'],
])('rejects invalid %s → %s', (from, to, reason) => {
  expect(() => parseCompanies(csv.replace(from, to))).toThrow(reason)
})
