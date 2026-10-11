import { describe, expect, it } from 'vitest'
import {
  SUBSCRIPTION_TIER_DEFAULTS,
  buildSubscriptionPaymentMetadata,
  isSameJodAmount,
  isSubscriptionPeriodCurrent,
  parseSubscriptionPaymentMetadata,
  resolveSubscriptionTierPricing,
  validateAndCalculateSubscriptionPrice,
} from '../../shared/subscriptionPricing'

describe('subscription pricing', () => {
  it.each([
    ['free', 0, 3, 0],
    ['free', 4, 7, 12],
    ['basic', 0, 10, 15],
    ['basic', 4, 14, 23],
    ['premium', 0, 25, 25],
    ['premium', 9, 34, 38.5],
    ['elite', 0, 50, 40],
    ['elite', 50, 100, 90],
  ] as const)(
    'calculates %s with %i extra units as %i units for %f JOD',
    (tierCode, extraUnits, expectedLimit, expectedPrice) => {
      const result = validateAndCalculateSubscriptionPrice(
        {
          code: tierCode,
          monthly_price_jod: SUBSCRIPTION_TIER_DEFAULTS[tierCode].monthlyPriceJod,
          extra_unit_price_jod: SUBSCRIPTION_TIER_DEFAULTS[tierCode].extraUnitPriceJod,
          managed_units_limit: SUBSCRIPTION_TIER_DEFAULTS[tierCode].baseManagedUnitsLimit,
          max_extra_units: SUBSCRIPTION_TIER_DEFAULTS[tierCode].maxExtraUnits,
        },
        extraUnits,
      )

      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.value.managedUnitsLimit).toBe(expectedLimit)
      expect(result.value.totalMonthlyPriceJod).toBe(expectedPrice)
    },
  )

  it.each([
    ['free', 5],
    ['basic', 5],
    ['premium', 10],
    ['elite', 51],
  ] as const)('rejects extras above the %s plan cap', (tierCode, extraUnits) => {
    const result = validateAndCalculateSubscriptionPrice({ code: tierCode }, extraUnits)
    expect(result).toEqual({ ok: false, code: 'EXTRA_UNITS_LIMIT_REACHED' })
  })

  it.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, 'one', '', true, []])(
    'rejects an invalid extra-unit quantity (%s)',
    (extraUnits) => {
      const result = validateAndCalculateSubscriptionPrice({ code: 'basic' }, extraUnits)
      expect(result).toEqual({ ok: false, code: 'INVALID_EXTRA_UNITS' })
    },
  )

  it('normalizes Postgres numeric strings and rounds money to fils', () => {
    const pricing = resolveSubscriptionTierPricing({
      code: 'custom',
      monthly_price_jod: '10.105',
      extra_unit_price_jod: '1.255',
      managed_units_limit: '8',
      max_extra_units: '2',
    })
    expect(pricing).toEqual({
      code: 'custom',
      monthlyPriceJod: 10.11,
      extraUnitPriceJod: 1.26,
      baseManagedUnitsLimit: 8,
      maxExtraUnits: 2,
    })
  })

  it('rejects an unknown tier with incomplete pricing', () => {
    expect(resolveSubscriptionTierPricing({ code: 'unknown' })).toBeNull()
  })

  it('uses the complete agreed tier default instead of mixing an old schema with new pricing', () => {
    expect(
      resolveSubscriptionTierPricing({
        code: 'basic',
        monthly_price_jod: 9.99,
        managed_units_limit: 15,
      }),
    ).toEqual(SUBSCRIPTION_TIER_DEFAULTS.basic)
  })
})

describe('subscription payment metadata', () => {
  const hostId = 'fa64b7e7-51fb-4ed4-a8fc-19fb6f1662c5'

  it('round-trips tier, extra units, and owner in the current format', () => {
    const metadata = buildSubscriptionPaymentMetadata('premium', 7, hostId)
    expect(metadata).toBe(`subscription:premium:7:${hostId}`)
    expect(parseSubscriptionPaymentMetadata(metadata)).toEqual({
      tierCode: 'premium',
      extraUnits: 7,
      hostId,
      legacy: false,
    })
  })

  it('supports legacy metadata as zero extra units', () => {
    expect(parseSubscriptionPaymentMetadata(`subscription:basic:${hostId}`)).toEqual({
      tierCode: 'basic',
      extraUnits: 0,
      hostId,
      legacy: true,
    })
  })

  it.each([
    '',
    'boost:7:building:host',
    `subscription:basic:-1:${hostId}`,
    `subscription:basic:1.5:${hostId}`,
    `subscription:basic:1:${hostId}:extra`,
  ])('rejects malformed metadata (%s)', (metadata) => {
    expect(parseSubscriptionPaymentMetadata(metadata)).toBeNull()
  })
})

describe('JOD amount comparison', () => {
  it('compares numeric gateway strings at fils precision', () => {
    expect(isSameJodAmount('38.500', 38.5)).toBe(true)
    expect(isSameJodAmount('38.49', 38.5)).toBe(false)
    expect(isSameJodAmount(undefined, 38.5)).toBe(false)
  })
})

describe('subscription billing period', () => {
  const now = Date.parse('2026-07-17T00:00:00Z')

  it('keeps permanent free subscriptions current when they have no period end', () => {
    expect(isSubscriptionPeriodCurrent('active', null, now)).toBe(true)
  })

  it('keeps a paid period current until its end', () => {
    expect(isSubscriptionPeriodCurrent('active', '2026-07-18T00:00:00Z', now)).toBe(true)
  })

  it('expires capacity at the period end and for inactive statuses', () => {
    expect(isSubscriptionPeriodCurrent('active', '2026-07-17T00:00:00Z', now)).toBe(false)
    expect(isSubscriptionPeriodCurrent('past_due', '2026-07-18T00:00:00Z', now)).toBe(false)
    expect(isSubscriptionPeriodCurrent('active', 'invalid-date', now)).toBe(false)
  })
})
