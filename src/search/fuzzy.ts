import Fuse from 'fuse.js'

// With a bound of one, skip the first mismatch and require equal remainders.
// A longer string skips one extra character, equal lengths use substitution.
export function oneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1 || a === b) return false
  let i = 0
  while (i < Math.min(a.length, b.length) && a[i] === b[i]) i++
  return a.slice(i + Number(a.length >= b.length)) === b.slice(i + Number(b.length >= a.length))
}

export function fuzzyMatcher(vocabulary: Set<string>, threshold: number) {
  const fuse = new Fuse([...vocabulary], { threshold, includeScore: true, ignoreLocation: true })
  return (query: string[]) => {
    const choices = query.map(word => {
      if (vocabulary.has(word)) return new Map([[word, 0]])
      const scores = new Map<string, number>()
      if (word.length >= 4 && word.length <= 32) {
        for (const { item, score } of fuse.search(word)) {
          // Fuse can score a short substring as nearly exact inside a long word.
          if (Math.abs(item.length - word.length) > word.length * threshold) continue
          if (score !== undefined && score <= threshold) scores.set(item, score)
        }
      }
      return scores
    })
    if (choices.some(scores => !scores.size)) return
    return (words: string[]) => {
      let total = 0
      for (const scores of choices) {
        const best = Math.min(...words.map(word => scores.get(word) ?? Infinity))
        if (!Number.isFinite(best)) return
        total += best
      }
      return total / choices.length
    }
  }
}
