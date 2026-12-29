// Exactly one insertion, deletion, substitution or adjacent swap. At distance
// one only the first mismatch can start the edit, so no matrix is needed.
export function oneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1 || a === b) return false
  let i = 0
  while (i < Math.min(a.length, b.length) && a[i] === b[i]) i++
  if (a.length > b.length) return a.slice(i + 1) === b.slice(i)
  if (a.length < b.length) return a.slice(i) === b.slice(i + 1)
  return a.slice(i + 1) === b.slice(i + 1) || swappedAt(a, b, i)
}

function swappedAt(a: string, b: string, i: number) {
  return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)
}

export function adjacentSwap(a: string, b: string) {
  if (a.length !== b.length || a === b) return false
  let i = 0
  while (a[i] === b[i]) i++
  return swappedAt(a, b, i)
}
