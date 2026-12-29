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
