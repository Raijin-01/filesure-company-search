// Snapshot checks only. These are not general rules for Indian companies.
export const columns = [
  'company_number', 'name', 'old_name', 'state', 'incorporated', 'status', 'paid_up_capital_inr',
] as const

export type CsvRow = Record<typeof columns[number], string>

export function issues(row: CsvRow): string[] {
  const errors: string[] = []
  for (const key of columns) {
    if (key !== 'old_name' && !row[key].trim()) errors.push('missing ' + key)
  }
  if (!/^U\d{5}[A-Z]{2}\d{4}(PTC|PLC)\d{6}$/.test(row.company_number)) errors.push('number')
  const date = new Date(row.incorporated)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(row.incorporated) ||
      !Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== row.incorporated) {
    errors.push('date')
  } else if (row.company_number.slice(8, 12) !== row.incorporated.slice(0, 4)) {
    errors.push('year mismatch')
  }
  if (!/^\d+$/.test(row.paid_up_capital_inr) ||
      !Number.isSafeInteger(Number(row.paid_up_capital_inr))) errors.push('capital')
  return errors
}
