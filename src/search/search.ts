import type { Company } from '../data/companies.ts'
import { meaningful, nameKey, normalize, repairSuffix } from './normalize.ts'
import { buildIndex } from './index.ts'
import { matchName, passes, type Filters } from './match.ts'
import { fuzzyMatcher } from './fuzzy.ts'
import { oneEdit } from './edit.ts'
import { rank, type Hit } from './rank.ts'

export const maxQueryLength = 128
export const defaultThreshold = 0.3

export function createSearch(companies: readonly Company[], threshold = defaultThreshold) {
  const { numbers, names, vocabulary } = buildIndex(companies)
  const fuzzy = fuzzyMatcher(vocabulary, threshold)

  return function search(input: string, filters: Filters = {}): Hit[] {
    const literal = normalize(input)
    if (!literal) {
      return rank(companies.filter(c => passes(c, filters)).map(company => ({
        company, kind: 'directory', field: 'name', matchedValue: company.name, approximate: false,
      })))
    }
    if (literal.length > maxQueryLength) return []

    const id = literal.toUpperCase().replace(/[^A-Z0-9]/g, '')
    if (/\d/.test(id)) {
      const exact = numbers.get(id)
      if (exact) return passes(exact, filters)
        ? [{ company: exact, field: 'companyNumber', matchedValue: id, kind: 'number', approximate: false }]
        : []
      if (!/^[A-Z0-9]{20,22}$/.test(id)) return []
      const suggestions: Hit[] = []
      for (const [number, company] of numbers) {
        if (passes(company, filters) && oneEdit(number, id)) {
          suggestions.push({ company, field: 'companyNumber', matchedValue: number,
            kind: 'suggestion', approximate: true })
        }
      }
      return rank(suggestions)
    }

    const original = nameKey(literal)
    const key = repairSuffix(original, vocabulary)
    const words = meaningful(key)
    if (!words.length) return []
    const hits: Hit[] = []
    for (const entry of names) {
      const { company, field, matchedValue } = entry
      if (!passes(company, filters)) continue
      const kind = matchName(entry, literal, key, words)
      if (kind) hits.push({ company, field, matchedValue, kind, approximate: key !== original })
    }
    if (hits.length) return rank(hits)

    const scoreFor = fuzzy(words)
    if (!scoreFor) return []
    for (const entry of names) {
      const { company, field, matchedValue } = entry
      if (!passes(company, filters)) continue
      const score = scoreFor(entry.words)
      if (score !== undefined) {
        // At equal typo cost prefer the requested legal form and word count.
        const sameForm = key.endsWith(' limited') && words.length === entry.words.length
          && key.endsWith(' private limited') === entry.key.endsWith(' private limited')
        hits.push({ company, field, matchedValue, kind: 'fuzzy', approximate: true, score, sameForm })
      }
    }
    return rank(hits)
  }
}
