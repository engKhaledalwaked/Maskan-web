export interface ParseLocalizedNumberOptions {
  integer?: boolean
  min?: number
  max?: number
}

export interface SanitizeLocalizedNumberOptions {
  allowDecimal?: boolean
}

/** Convert Arabic-Indic and Eastern Arabic-Indic numerals to ASCII digits. */
export function toLatinDigits(value: unknown): string {
  return String(value ?? '')
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x06f0))
}

/** Normalize separators while preserving invalid characters for strict parsing. */
export function normalizeLocalizedNumberText(value: unknown): string {
  return toLatinDigits(value)
    .trim()
    .replace(/٫/g, '.')
    .replace(/[٬,\s\u00a0\u202f]/g, '')
}

/**
 * Normalize a value while the user types. Invalid characters are discarded and
 * only the first decimal separator is kept.
 */
export function sanitizeLocalizedNumberInput(
  value: unknown,
  options: SanitizeLocalizedNumberOptions = {},
): string {
  const allowDecimal = options.allowDecimal !== false
  const normalized = normalizeLocalizedNumberText(value)

  if (!allowDecimal) {
    return normalized.replace(/\D/g, '')
  }

  const digitsAndDots = normalized.replace(/[^\d.]/g, '')
  const dotIndex = digitsAndDots.indexOf('.')
  if (dotIndex === -1) return digitsAndDots

  const integerPart = digitsAndDots.slice(0, dotIndex) || '0'
  const fractionPart = digitsAndDots.slice(dotIndex + 1).replace(/\./g, '')
  return `${integerPart}.${fractionPart}`
}

/** Strictly parse a localized numeric field after converting its digits. */
export function parseLocalizedNumber(
  value: unknown,
  options: ParseLocalizedNumberOptions = {},
): number | null {
  if (typeof value === 'number') {
    return isAllowedNumber(value, options) ? value : null
  }

  const normalized = normalizeLocalizedNumberText(value)
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) return null

  const parsed = Number(normalized)
  return isAllowedNumber(parsed, options) ? parsed : null
}

export function parsePositiveLocalizedNumber(value: unknown): number | null {
  return parseLocalizedNumber(value, { min: Number.MIN_VALUE })
}

function isAllowedNumber(value: number, options: ParseLocalizedNumberOptions): boolean {
  if (!Number.isFinite(value)) return false
  if (options.integer && !Number.isInteger(value)) return false
  if (options.min !== undefined && value < options.min) return false
  if (options.max !== undefined && value > options.max) return false
  return true
}
