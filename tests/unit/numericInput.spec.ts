import { describe, expect, it } from 'vitest'
import { formatPrice } from '../../app/utils/formatters'
import {
  parseLocalizedNumber,
  parsePositiveLocalizedNumber,
  sanitizeLocalizedNumberInput,
  toLatinDigits,
} from '../../shared/numericInput'

describe('localized numeric input', () => {
  it.each([
    ['١٢٥', '125'],
    ['۱۲۵', '125'],
    ['رقم ١۲٣', 'رقم 123'],
  ])('converts Arabic digit variants in %s', (value, expected) => {
    expect(toLatinDigits(value)).toBe(expected)
  })

  it('normalizes localized decimal and thousands separators while typing', () => {
    expect(sanitizeLocalizedNumberInput('١٬٢٣٤٫٥٠')).toBe('1234.50')
    expect(sanitizeLocalizedNumberInput('۱۲۳.۴۵')).toBe('123.45')
  })

  it('parses localized numbers strictly', () => {
    expect(parseLocalizedNumber('١٬٢٣٤٫٥')).toBe(1234.5)
    expect(parseLocalizedNumber('۱۲۳')).toBe(123)
    expect(parseLocalizedNumber('12abc')).toBeNull()
    expect(parseLocalizedNumber('')).toBeNull()
  })

  it('accepts only positive property prices', () => {
    expect(parsePositiveLocalizedNumber('١٢٫٥')).toBe(12.5)
    expect(parsePositiveLocalizedNumber('٠')).toBeNull()
    expect(parsePositiveLocalizedNumber('-١')).toBeNull()
  })
})

describe('price formatting', () => {
  it.each(['ar', 'en'])('always uses Latin digits in the %s locale', (locale) => {
    const result = formatPrice(1234.5, 'JOD', locale)

    expect(result).not.toMatch(/[٠-٩۰-۹]/)
    expect(result).toContain('1')
    expect(result).toContain('5')
  })

  it('does not round half-dinar prices to a whole number', () => {
    expect(formatPrice(1.5, 'JOD', 'en')).toContain('1.5')
  })
})
