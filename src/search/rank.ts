import type { Company } from '../data/companies.ts'

const priority = {
  number: 0, registered: 1, historical: 2, normalized: 3,
  prefix: 4, tokens: 5, fuzzy: 6, suggestion: 7, directory: 8,
}

export type Hit = {
  company: Company
  kind: keyof typeof priority
  field: 'name' | 'oldName' | 'companyNumber'
  matchedValue: string
  approximate: boolean
  score?: number
  sameForm?: boolean
}

function compare(a: Hit, b: Hit) {
  return priority[a.kind] - priority[b.kind]
    || (a.score ?? 0) - (b.score ?? 0)
    || Number(!!b.sameForm) - Number(!!a.sameForm)
    || Number(a.field === 'oldName') - Number(b.field === 'oldName')
    || a.company.name.localeCompare(b.company.name, 'en')
    || a.company.companyNumber.localeCompare(b.company.companyNumber, 'en')
}

export function rank(hits: Hit[]) {
  const seen = new Set<string>()
  return hits.sort(compare).filter(({ company }) => {
    if (seen.has(company.companyNumber)) return false
    seen.add(company.companyNumber)
    return true
  })
}
