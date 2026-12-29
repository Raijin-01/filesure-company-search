import Papa from 'papaparse'
import { columns, issues, type CsvRow } from './profile.ts'

const statuses = ['Active', 'Amalgamated', 'Strike Off', 'Under Liquidation'] as const
export type Status = typeof statuses[number]
export type Company = Readonly<{
  companyNumber: string
  name: string
  oldName: string | null
  state: string
  incorporated: string
  status: Status
  paidUpCapitalInr: number
}>

export function parseCompanies(csv: string): Company[] {
  const { data, errors } = Papa.parse<string[]>(csv.replace(/\r?\n$/, ''), { delimiter: ',' })
  if (errors.length) throw new Error('CSV parse error: ' + errors[0].message)
  if (JSON.stringify(data.shift()) !== JSON.stringify(columns)) throw new Error('Unexpected CSV header')
  if (data.length !== 600) throw new Error('Expected 600 companies, received ' + data.length)

  const seen = new Set<string>()
  return data.map((fields, index) => {
    const location = 'CSV record ' + (index + 2) + ': '
    if (fields.length !== columns.length) throw new Error(location + 'expected seven fields')
    const row = Object.fromEntries(columns.map((c, i) => [c, fields[i]])) as CsvRow
    const problems = issues(row)
    if (problems.length) throw new Error(location + problems.join(', '))
    const status = statuses.find(value => value === row.status)
    if (!status) throw new Error(location + 'unknown status')
    if (seen.has(row.company_number)) throw new Error(location + 'duplicate company number')
    seen.add(row.company_number)
    return {
      companyNumber: row.company_number,
      name: row.name,
      oldName: row.old_name.trim() ? row.old_name : null,
      state: row.state,
      incorporated: row.incorporated,
      status,
      paidUpCapitalInr: Number(row.paid_up_capital_inr),
    }
  })
}

let directory: Promise<Company[]> | undefined
export function loadCompanies(): Promise<Company[]> {
  directory ??= import('../../data/companies.csv?raw')
    .then(asset => parseCompanies(asset.default))
    .catch(error => {
      directory = undefined
      throw error
    })
  return directory
}
