import { adjacentSwap, oneEdit } from './edit.ts'

// Only for lookup keys. Preserve the source value for display.
export function normalize(value: string): string {
  return value.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase()
}

// Input has already passed through normalize. Keep "india" as a word.
export function nameKey(value: string): string {
  return value.replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
    .replace(/\bpvt\b/g, 'private').replace(/\bltd\b/g, 'limited')
}

export function meaningful(key: string): string[] {
  return key.split(' ').filter(word => word && word !== 'private' && word !== 'limited')
}

// Restrict correction to legal positions. Short abbreviations allow only
// swaps, since arbitrary edits could turn unrelated words into suffixes.
export function repairSuffix(key: string, vocabulary: Set<string>): string {
  const parts = key.split(' ')
  const last = parts.length - 1
  if (last < 1) return key
  const limited = parts[last]
  if (limited !== 'limited') {
    if (vocabulary.has(limited) || !(oneEdit(limited, 'limited') || adjacentSwap(limited, 'ltd'))) return key
    parts[last] = 'limited'
  }
  const prior = parts[last - 1]
  if (last > 1 && !vocabulary.has(prior) && (oneEdit(prior, 'private') || adjacentSwap(prior, 'pvt'))) {
    parts[last - 1] = 'private'
  }
  return parts.join(' ')
}
