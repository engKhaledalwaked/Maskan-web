const CITY_ALIASES: ReadonlyArray<readonly [canonical: string, aliases: readonly string[]]> = [
  ['amman', ['amman', 'عمان']],
  ['irbid', ['irbid', 'اربد']],
  ['aqaba', ['aqaba', 'العقبه', 'عقبه']],
  ['madaba', ['madaba', 'مادبا']],
  ['maan', ['maan', "ma'an", 'معان']],
  ['ajloun', ['ajloun', 'عجلون']],
  ['salt', ['salt', 'al salt', 'السلط', 'سلط']],
  ['karak', ['karak', 'al karak', 'الكرك', 'كرك']],
  ['zarqa', ['zarqa', 'az zarqa', 'الزرقاء', 'زرقاء']],
  ['jerash', ['jerash', 'جرش']],
]

export const PROPERTY_CITY_OPTIONS = [
  { value: 'Amman', key: 'amman' },
  { value: 'Irbid', key: 'irbid' },
  { value: 'Aqaba', key: 'aqaba' },
  { value: 'Madaba', key: 'madaba' },
  { value: 'Maan', key: 'maan' },
  { value: 'Ajloun', key: 'ajloun' },
  { value: 'Salt', key: 'salt' },
  { value: 'Karak', key: 'karak' },
  { value: 'Zarqa', key: 'zarqa' },
  { value: 'Jerash', key: 'jerash' },
] as const

function normalizeCityText(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLocaleLowerCase('en')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/ـ/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
}

/** Returns one stable key for supported Arabic and English city names. */
export function normalizeCityName(value: unknown): string {
  const normalized = normalizeCityText(value)
  if (!normalized) return ''

  for (const [canonical, aliases] of CITY_ALIASES) {
    if (
      aliases.some((alias) => {
        const normalizedAlias = normalizeCityText(alias)
        return (
          normalized === normalizedAlias ||
          normalized.startsWith(`${normalizedAlias} `) ||
          normalized.endsWith(` ${normalizedAlias}`)
        )
      })
    ) {
      return canonical
    }
  }

  return normalized
}

/** Matches API/UI city filters even when one side is Arabic and the other English. */
export function matchesCity(propertyCity: unknown, requestedCity: unknown): boolean {
  const propertyValue = normalizeCityName(propertyCity)
  const requestedValue = normalizeCityName(requestedCity)
  if (!requestedValue) return true
  if (!propertyValue) return false

  return (
    propertyValue === requestedValue || propertyValue.includes(requestedValue) || requestedValue.includes(propertyValue)
  )
}
