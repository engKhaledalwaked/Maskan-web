export const BOOST_PRICING_VERSION = 'v1' as const

export const BOOST_LEVELS = ['basic', 'pro'] as const
export type BoostLevel = (typeof BOOST_LEVELS)[number]

export const BOOST_DURATIONS = [7, 14, 30] as const
export type BoostDurationDays = (typeof BOOST_DURATIONS)[number]

export interface BoostUnitBracket {
  code: string
  minUnits: number
  maxUnits: number | null
  weeklyBasicPriceJod: number
}

export const BOOST_UNIT_BRACKETS: readonly BoostUnitBracket[] = [
  { code: 'units_1_2', minUnits: 1, maxUnits: 2, weeklyBasicPriceJod: 2 },
  { code: 'units_3_5', minUnits: 3, maxUnits: 5, weeklyBasicPriceJod: 2.5 },
  { code: 'units_6_10', minUnits: 6, maxUnits: 10, weeklyBasicPriceJod: 3.5 },
  { code: 'units_11_20', minUnits: 11, maxUnits: 20, weeklyBasicPriceJod: 5 },
  { code: 'units_21_50', minUnits: 21, maxUnits: 50, weeklyBasicPriceJod: 7 },
  { code: 'units_51_plus', minUnits: 51, maxUnits: null, weeklyBasicPriceJod: 9 },
] as const

const DURATION_MULTIPLIERS: Readonly<Record<BoostDurationDays, number>> = {
  7: 1,
  14: 1.75,
  30: 3,
}

export interface BoostPackagePrices {
  pricingVersion: typeof BOOST_PRICING_VERSION
  durationDays: BoostDurationDays
  unitCount: number
  bracketCode: string
  weeklyBasicPriceJod: number
  durationMultiplier: number
  basicPriceJod: number
  proPriceJod: number
}

export interface BoostPrice extends BoostPackagePrices {
  level: BoostLevel
  priceJod: number
}

export type BoostPriceErrorCode =
  | 'INVALID_BOOST_LEVEL'
  | 'INVALID_DURATION'
  | 'INVALID_UNIT_COUNT'

export type BoostPackagePricesResult =
  | { ok: true; value: BoostPackagePrices }
  | { ok: false; code: Exclude<BoostPriceErrorCode, 'INVALID_BOOST_LEVEL'> }

export type BoostPriceResult =
  | { ok: true; value: BoostPrice }
  | { ok: false; code: BoostPriceErrorCode }

export interface BoostPaymentMetadata {
  pricingVersion: typeof BOOST_PRICING_VERSION
  level: BoostLevel
  durationDays: BoostDurationDays
  unitCount: number
  buildingId: string
  hostId: string
}

export interface BoostQuoteSnapshot {
  packageId: string
  pricingVersion: typeof BOOST_PRICING_VERSION
  level: BoostLevel
  durationDays: BoostDurationDays
  unitCount: number
  chargedPriceJod: number
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function isBoostLevel(value: unknown): value is BoostLevel {
  return typeof value === 'string' && BOOST_LEVELS.includes(value as BoostLevel)
}

export function isBoostDuration(value: unknown): value is BoostDurationDays {
  return typeof value === 'number'
    && BOOST_DURATIONS.includes(value as BoostDurationDays)
}

export function roundToNearestHalfJod(value: number): number {
  return Math.round((value + Number.EPSILON) * 2) / 2
}

export function findBoostUnitBracket(unitCount: number): BoostUnitBracket | null {
  if (!Number.isSafeInteger(unitCount) || unitCount < 1) return null
  return BOOST_UNIT_BRACKETS.find((bracket) =>
    unitCount >= bracket.minUnits
    && (bracket.maxUnits === null || unitCount <= bracket.maxUnits)
  ) || null
}

export function calculateBoostPackagePrices(
  unitCount: unknown,
  durationDays: unknown,
): BoostPackagePricesResult {
  if (!Number.isSafeInteger(unitCount) || Number(unitCount) < 1) {
    return { ok: false, code: 'INVALID_UNIT_COUNT' }
  }
  if (!isBoostDuration(durationDays)) {
    return { ok: false, code: 'INVALID_DURATION' }
  }

  const normalizedUnitCount = Number(unitCount)
  const bracket = findBoostUnitBracket(normalizedUnitCount)
  if (!bracket) return { ok: false, code: 'INVALID_UNIT_COUNT' }

  const durationMultiplier = DURATION_MULTIPLIERS[durationDays]
  const basicPriceJod = roundToNearestHalfJod(
    bracket.weeklyBasicPriceJod * durationMultiplier,
  )

  return {
    ok: true,
    value: {
      pricingVersion: BOOST_PRICING_VERSION,
      durationDays,
      unitCount: normalizedUnitCount,
      bracketCode: bracket.code,
      weeklyBasicPriceJod: bracket.weeklyBasicPriceJod,
      durationMultiplier,
      basicPriceJod,
      proPriceJod: basicPriceJod * 2,
    },
  }
}

export function calculateBoostPrice(
  unitCount: unknown,
  durationDays: unknown,
  level: unknown,
): BoostPriceResult {
  if (!isBoostLevel(level)) return { ok: false, code: 'INVALID_BOOST_LEVEL' }

  const prices = calculateBoostPackagePrices(unitCount, durationDays)
  if (!prices.ok) return prices

  return {
    ok: true,
    value: {
      ...prices.value,
      level,
      priceJod: level === 'pro' ? prices.value.proPriceJod : prices.value.basicPriceJod,
    },
  }
}

export function getEffectiveBoostLevel(
  level: unknown,
  expiresAt: unknown,
  nowMs = Date.now(),
): BoostLevel | null {
  if (!isBoostLevel(level) || typeof expiresAt !== 'string') return null
  const expiresAtMs = Date.parse(expiresAt)
  return Number.isFinite(expiresAtMs) && expiresAtMs > nowMs ? level : null
}

export function buildBoostPaymentMetadata(
  level: unknown,
  durationDays: unknown,
  unitCount: unknown,
  buildingId: unknown,
  hostId: unknown,
): string {
  const metadata = validateBoostMetadataParts(
    level,
    durationDays,
    unitCount,
    buildingId,
    hostId,
  )
  if (!metadata) throw new TypeError('Invalid boost payment metadata')

  return [
    'boost',
    BOOST_PRICING_VERSION,
    metadata.level,
    metadata.durationDays,
    metadata.unitCount,
    metadata.buildingId,
    metadata.hostId,
  ].join(':')
}

export function parseBoostPaymentMetadata(raw: unknown): BoostPaymentMetadata | null {
  if (typeof raw !== 'string') return null
  const parts = raw.split(':')
  if (parts.length !== 7 || parts[0] !== 'boost' || parts[1] !== BOOST_PRICING_VERSION) {
    return null
  }

  const durationText = parts[3] || ''
  const unitCountText = parts[4] || ''
  if (!/^(?:7|14|30)$/.test(durationText) || !/^[1-9]\d*$/.test(unitCountText)) {
    return null
  }

  return validateBoostMetadataParts(
    parts[2],
    Number(durationText),
    Number(unitCountText),
    parts[5],
    parts[6],
  )
}

export function parseBoostQuoteSnapshot(value: unknown): BoostQuoteSnapshot | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const quote = value as Record<string, unknown>
  const packageId = quote.packageId
  const pricingVersion = quote.pricingVersion
  const level = quote.boostLevel
  const durationDays = Number(quote.durationDays)
  const unitCount = Number(quote.unitCount)
  const chargedPriceJod = Number(quote.chargedPriceJod)

  if (
    typeof packageId !== 'string'
    || !UUID_PATTERN.test(packageId)
    || pricingVersion !== BOOST_PRICING_VERSION
    || !isBoostLevel(level)
    || !isBoostDuration(durationDays)
    || !Number.isSafeInteger(unitCount)
    || unitCount < 1
    || !Number.isFinite(chargedPriceJod)
    || chargedPriceJod <= 0
  ) {
    return null
  }

  return {
    packageId: packageId.toLowerCase(),
    pricingVersion,
    level,
    durationDays,
    unitCount,
    chargedPriceJod,
  }
}

function validateBoostMetadataParts(
  level: unknown,
  durationDays: unknown,
  unitCount: unknown,
  buildingId: unknown,
  hostId: unknown,
): BoostPaymentMetadata | null {
  if (
    !isBoostLevel(level)
    || !isBoostDuration(durationDays)
    || !Number.isSafeInteger(unitCount)
    || Number(unitCount) < 1
    || typeof buildingId !== 'string'
    || !UUID_PATTERN.test(buildingId)
    || typeof hostId !== 'string'
    || !UUID_PATTERN.test(hostId)
  ) {
    return null
  }

  return {
    pricingVersion: BOOST_PRICING_VERSION,
    level,
    durationDays,
    unitCount: Number(unitCount),
    buildingId: buildingId.toLowerCase(),
    hostId: hostId.toLowerCase(),
  }
}
