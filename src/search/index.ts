import type { Company } from '../data/companies.ts'
import { meaningful, nameKey, normalize } from './normalize.ts'

export type Entry = {
  company: Company
  field: 'name' | 'oldName'
  matchedValue: string
  literal: string
  key: string
  words: string[]
}

export function buildIndex(companies: readonly Company[]) {
  const numbers = new Map<string, Company>()
  const names: Entry[] = []
  const vocabulary = new Set<string>()
  for (const company of companies) {
    numbers.set(company.companyNumber, company)
    for (const field of ['name', 'oldName'] as const) {
      const matchedValue = company[field]
      if (!matchedValue) continue
      const literal = normalize(matchedValue)
      const key = nameKey(literal)
      const words = meaningful(key)
      names.push({ company, field, matchedValue, literal, key, words })
      for (const word of words) vocabulary.add(word)
    }
  }
  return { numbers, names, vocabulary }
}
