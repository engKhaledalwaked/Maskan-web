export type SubscriptionTierCode = 'free' | 'basic' | 'premium' | 'elite'

export interface SubscriptionTierPricingSource {
  code: string
  monthly_price_jod?: number | string | null
  extra_unit_price_jod?: number | string | null
  managed_units_limit?: number | string | null
  max_extra_units?: number | string | null
}

export interface SubscriptionTierPricing {
  code: string
  monthlyPriceJod: number
  extraUnitPriceJod: number
  baseManagedUnitsLimit: number
  maxExtraUnits: number
}

export interface SubscriptionPriceCalculation extends SubscriptionTierPricing {
  extraUnits: number
  managedUnitsLimit: number
  extraUnitsPriceJod: number
  totalMonthlyPriceJod: number
}

export type SubscriptionPriceErrorCode =
  | 'INVALID_TIER_PRICING'
  | 'INVALID_EXTRA_UNITS'
  | 'EXTRA_UNITS_LIMIT_REACHED'

export type SubscriptionPriceResult =
  | { ok: true; value: SubscriptionPriceCalculation }
  | { ok: false; code: SubscriptionPriceErrorCode }

export interface SubscriptionPaymentMetadata {
  tierCode: string
  extraUnits: number
  hostId: string
  legacy: boolean
}

/**
 * Application-side defaults keep reads deterministic while a newly deployed
 * web server and its database migration are rolling out. The database remains
 * the source of truth whenever it supplies a valid value.
 */
export const SUBSCRIPTION_TIER_DEFAULTS: Readonly<Record<SubscriptionTierCode, SubscriptionTierPricing>> = {
  free: {
    code: 'free',
    monthlyPriceJod: 0,
    extraUnitPriceJod: 3,
    baseManagedUnitsLimit: 3,
    maxExtraUnits: 4,
  },
  basic: {
    code: 'basic',
    monthlyPriceJod: 15,
    extraUnitPriceJod: 2,
    baseManagedUnitsLimit: 10,
    maxExtraUnits: 4,
  },
  premium: {
    code: 'premium',
    monthlyPriceJod: 25,
    extraUnitPriceJod: 1.5,
    baseManagedUnitsLimit: 25,
    maxExtraUnits: 9,
  },
  elite: {
    code: 'elite',
    monthlyPriceJod: 40,
    extraUnitPriceJod: 1,
    baseManagedUnitsLimit: 50,
    maxExtraUnits: 50,
  },
}

function finiteNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

function nonNegativeMoney(value: unknown, fallback?: number): number | null {
  const number = finiteNumber(value)
  if (number !== null && number >= 0) return roundJod(number)
  return fallback === undefined ? null : fallback
}

function nonNegativeInteger(value: unknown, fallback?: number): number | null {
  const number = finiteNumber(value)
  if (number !== null && Number.isInteger(number) && number >= 0) return number
  return fallback === undefined ? null : fallback
}

/** Resolve database numeric strings, with an atomic fallback during schema rollout. */
export function resolveSubscriptionTierPricing(
  source: SubscriptionTierPricingSource,
): SubscriptionTierPricing | null {
  const defaults = SUBSCRIPTION_TIER_DEFAULTS[source.code as SubscriptionTierCode]
  const monthlyPriceJod = nonNegativeMoney(source.monthly_price_jod)
  const extraUnitPriceJod = nonNegativeMoney(source.extra_unit_price_jod)
  const baseManagedUnitsLimit = nonNegativeInteger(source.managed_units_limit)
  const maxExtraUnits = nonNegativeInteger(source.max_extra_units)

  if (
    monthlyPriceJod === null
    || extraUnitPriceJod === null
    || baseManagedUnitsLimit === null
    || baseManagedUnitsLimit < 1
    || maxExtraUnits === null
  ) {
    return defaults ? { ...defaults } : null
  }

  return {
    code: source.code,
    monthlyPriceJod,
    extraUnitPriceJod,
    baseManagedUnitsLimit,
    maxExtraUnits,
  }
}

/** Money calculations are done in fils (1/100 JOD) to avoid float drift. */
export function roundJod(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function validateAndCalculateSubscriptionPrice(
  source: SubscriptionTierPricingSource,
  requestedExtraUnits: unknown = 0,
): SubscriptionPriceResult {
  const pricing = resolveSubscriptionTierPricing(source)
  if (!pricing) return { ok: false, code: 'INVALID_TIER_PRICING' }

  const extraUnits = requestedExtraUnits === undefined || requestedExtraUnits === null
    ? 0
    : typeof requestedExtraUnits === 'number'
      ? requestedExtraUnits
      : typeof requestedExtraUnits === 'string' && /^\d+$/.test(requestedExtraUnits)
        ? Number(requestedExtraUnits)
        : Number.NaN
  if (!Number.isInteger(extraUnits) || extraUnits < 0) {
    return { ok: false, code: 'INVALID_EXTRA_UNITS' }
  }
  if (extraUnits > pricing.maxExtraUnits) {
    return { ok: false, code: 'EXTRA_UNITS_LIMIT_REACHED' }
  }

  const extraUnitsPriceJod = roundJod(extraUnits * pricing.extraUnitPriceJod)
  return {
    ok: true,
    value: {
      ...pricing,
      extraUnits,
      managedUnitsLimit: pricing.baseManagedUnitsLimit + extraUnits,
      extraUnitsPriceJod,
      totalMonthlyPriceJod: roundJod(pricing.monthlyPriceJod + extraUnitsPriceJod),
    },
  }
}

export function buildSubscriptionPaymentMetadata(
  tierCode: string,
  extraUnits: number,
  hostId: string,
): string {
  return `subscription:${tierCode}:${extraUnits}:${hostId}`
}

/** Parses both the current four-part metadata and legacy metadata without quantity. */
export function parseSubscriptionPaymentMetadata(raw: unknown): SubscriptionPaymentMetadata | null {
  if (typeof raw !== 'string') return null
  const parts = raw.split(':')
  if (parts[0] !== 'subscription') return null

  if (parts.length === 3) {
    const [, tierCode, hostId] = parts
    if (!tierCode || !hostId) return null
    return { tierCode, extraUnits: 0, hostId, legacy: true }
  }

  if (parts.length === 4) {
    const [, tierCode, extraUnitsText, hostId] = parts
    if (!tierCode || !hostId || !/^\d+$/.test(extraUnitsText || '')) return null
    const extraUnits = Number(extraUnitsText)
    if (!Number.isSafeInteger(extraUnits)) return null
    return { tierCode, extraUnits, hostId, legacy: false }
  }

  return null
}

export function isSameJodAmount(left: unknown, right: unknown): boolean {
  const leftNumber = finiteNumber(left)
  const rightNumber = finiteNumber(right)
  if (leftNumber === null || rightNumber === null) return false
  return Math.round(leftNumber * 100) === Math.round(rightNumber * 100)
}

/** A null period end represents the permanent free tier; paid periods expire. */
export function isSubscriptionPeriodCurrent(
  status: unknown,
  currentPeriodEnd: unknown,
  nowMs = Date.now(),
): boolean {
  if (status !== 'active' && status !== 'trialing') return false
  if (currentPeriodEnd === null || currentPeriodEnd === undefined || currentPeriodEnd === '') {
    return true
  }

  const periodEndMs = Date.parse(String(currentPeriodEnd))
  return Number.isFinite(periodEndMs) && periodEndMs > nowMs
}
