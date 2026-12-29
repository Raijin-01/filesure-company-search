// Only for lookup keys. Preserve the source value for display.
export function normalize(value: string): string {
  return value.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase()
}
