import type { Company } from '../data/companies.ts'
import type { Entry } from './index.ts'

export type Filters = Partial<Pick<Company, 'state' | 'status'>>

export function passes(company: Company, { state, status }: Filters) {
  return (!state || company.state === state) && (!status || company.status === status)
}

export function matchName(entry: Entry, literal: string, key: string, words: string[]) {
  if (entry.literal === literal) return entry.field === 'name' ? 'registered' : 'historical'
  if (entry.key === key) return 'normalized'
  if (entry.key.startsWith(key)) return 'prefix'
  const matches = words.every((word, i) => {
    if (entry.words.includes(word)) return true
    const partial = words.length > 1 && i === words.length - 1 && word.length >= 3
    return partial && entry.words.some(candidate => candidate.startsWith(word))
  })
  if (matches) return 'tokens'
}
