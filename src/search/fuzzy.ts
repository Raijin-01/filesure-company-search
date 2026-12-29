import Fuse from 'fuse.js'

import { adjacentSwap } from './edit.ts'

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
        // A swap can cost two edits in Fuse. Admit only a verified adjacent
        // pair at the cost of a single typo, still subject to the threshold.
        const cost = 1 / word.length
        if (cost <= threshold) {
          for (const item of vocabulary) {
            if (adjacentSwap(word, item)) scores.set(item, cost)
          }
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
