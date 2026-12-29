import { expect, test } from 'vitest'
import { normalize } from './normalize'

test('ignores case and repeated whitespace', () => {
  expect(normalize('  Lotus\t  LLP ')).toBe('lotus llp')
})
test('preserves leading zeroes', () => {
  expect(normalize('00123')).toBe('00123')
})
test('treats whitespace as empty', () => {
  expect(normalize(' \n ')).toBe('')
})
