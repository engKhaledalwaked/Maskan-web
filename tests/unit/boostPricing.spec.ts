import { describe, expect, it } from 'vitest'
import {
  BOOST_PRICING_VERSION,
  BOOST_UNIT_BRACKETS,
  buildBoostPaymentMetadata,
  calculateBoostPackagePrices,
  calculateBoostPrice,
  findBoostUnitBracket,
  getEffectiveBoostLevel,
  parseBoostPaymentMetadata,
  parseBoostQuoteSnapshot,
  roundToNearestHalfJod,
} from '../../shared/boostPricing'

describe('boost pricing brackets', () => {
  it.each([
    [1, 'units_1_2', 2],
    [2, 'units_1_2', 2],
    [3, 'units_3_5', 2.5],
    [5, 'units_3_5', 2.5],
    [6, 'units_6_10', 3.5],
    [10, 'units_6_10', 3.5],
    [11, 'units_11_20', 5],
    [20, 'units_11_20', 5],
    [21, 'units_21_50', 7],
    [50, 'units_21_50', 7],
    [51, 'units_51_plus', 9],
    [5000, 'units_51_plus', 9],
  ])('maps %i units to %s at %f JOD weekly', (unitCount, code, price) => {
    expect(findBoostUnitBracket(unitCount)).toMatchObject({
      code,
      weeklyBasicPriceJod: price,
    })
  })

  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])('rejects an invalid unit count (%s)', (unitCount) =>
    expect(findBoostUnitBracket(unitCount)).toBeNull(),
  )

  it('covers every bracket without gaps or overlap', () => {
    expect(BOOST_UNIT_BRACKETS.map(({ minUnits, maxUnits }) => [minUnits, maxUnits])).toEqual([
      [1, 2],
      [3, 5],
      [6, 10],
      [11, 20],
      [21, 50],
      [51, null],
    ])
  })
})

describe('boost duration and level pricing', () => {
  it('calculates the complete v1 bracket and duration matrix', () => {
    const matrix = [
      { units: 1, prices: { 7: 2, 14: 3.5, 30: 6 } },
      { units: 3, prices: { 7: 2.5, 14: 4.5, 30: 7.5 } },
      { units: 6, prices: { 7: 3.5, 14: 6, 30: 10.5 } },
      { units: 11, prices: { 7: 5, 14: 9, 30: 15 } },
      { units: 21, prices: { 7: 7, 14: 12.5, 30: 21 } },
      { units: 51, prices: { 7: 9, 14: 16, 30: 27 } },
    ] as const

    for (const row of matrix) {
      for (const duration of [7, 14, 30] as const) {
        const result = calculateBoostPackagePrices(row.units, duration)
        expect(result.ok).toBe(true)
        if (!result.ok) continue
        expect(result.value.basicPriceJod).toBe(row.prices[duration])
        expect(result.value.proPriceJod).toBe(row.prices[duration] * 2)
      }
    }
  })

  it.each([
    [1, 7, 2, 4],
    [1, 14, 3.5, 7],
    [1, 30, 6, 12],
    [3, 7, 2.5, 5],
    [3, 14, 4.5, 9],
    [3, 30, 7.5, 15],
    [6, 14, 6, 12],
    [11, 14, 9, 18],
    [21, 14, 12.5, 25],
    [51, 14, 16, 32],
    [51, 30, 27, 54],
  ])('%i units for %i days costs basic=%f and pro=%f', (unitCount, duration, basic, pro) => {
    const result = calculateBoostPackagePrices(unitCount, duration)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.pricingVersion).toBe(BOOST_PRICING_VERSION)
    expect(result.value.basicPriceJod).toBe(basic)
    expect(result.value.proPriceJod).toBe(pro)
  })

  it.each([
    [3, 14, 'basic', 4.5],
    [3, 14, 'pro', 9],
    [21, 30, 'basic', 21],
    [21, 30, 'pro', 42],
  ])('selects the %s price', (unitCount, duration, level, expected) => {
    const result = calculateBoostPrice(unitCount, duration, level)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.value.priceJod).toBe(expected)
  })

  it('rounds to the nearest half dinar', () => {
    expect(roundToNearestHalfJod(4.24)).toBe(4)
    expect(roundToNearestHalfJod(4.25)).toBe(4.5)
    expect(roundToNearestHalfJod(4.74)).toBe(4.5)
    expect(roundToNearestHalfJod(4.75)).toBe(5)
  })

  it.each([0, -1, 1.5, '3', Number.NaN])('rejects invalid units (%s)', (unitCount) => {
    expect(calculateBoostPackagePrices(unitCount, 7)).toEqual({
      ok: false,
      code: 'INVALID_UNIT_COUNT',
    })
  })

  it.each([1, 8, 15, 31, '7'])('rejects an unsupported duration (%s)', (duration) => {
    expect(calculateBoostPackagePrices(1, duration)).toEqual({
      ok: false,
      code: 'INVALID_DURATION',
    })
  })

  it.each(['', 'standard', 'premium', 'PRO', null])('rejects an invalid level (%s)', (level) => {
    expect(calculateBoostPrice(1, 7, level)).toEqual({
      ok: false,
      code: 'INVALID_BOOST_LEVEL',
    })
  })
})

describe('boost payment metadata', () => {
  const buildingId = '11111111-1111-4111-8111-111111111111'
  const hostId = '22222222-2222-4222-8222-222222222222'

  it('strictly round-trips the v1 contract', () => {
    const raw = buildBoostPaymentMetadata('pro', 30, 51, buildingId, hostId)
    expect(raw).toBe(`boost:v1:pro:30:51:${buildingId}:${hostId}`)
    expect(parseBoostPaymentMetadata(raw)).toEqual({
      pricingVersion: 'v1',
      level: 'pro',
      durationDays: 30,
      unitCount: 51,
      buildingId,
      hostId,
    })
  })

  it.each([
    '',
    `boost:7:${buildingId}:${hostId}`,
    `boost:v2:basic:7:1:${buildingId}:${hostId}`,
    `boost:v1:premium:7:1:${buildingId}:${hostId}`,
    `boost:v1:basic:8:1:${buildingId}:${hostId}`,
    `boost:v1:basic:7:0:${buildingId}:${hostId}`,
    `boost:v1:basic:7:01:${buildingId}:${hostId}`,
    `boost:v1:basic:7:1:not-a-uuid:${hostId}`,
    `boost:v1:basic:7:1:${buildingId}:not-a-uuid`,
    `boost:v1:basic:7:1:${buildingId}:${hostId}:extra`,
  ])('rejects malformed metadata (%s)', (raw) => {
    expect(parseBoostPaymentMetadata(raw)).toBeNull()
  })

  it('rejects invalid values when building metadata', () => {
    expect(() => buildBoostPaymentMetadata('basic', 8, 1, buildingId, hostId)).toThrow(TypeError)
    expect(() => buildBoostPaymentMetadata('basic', 7, 0, buildingId, hostId)).toThrow(TypeError)
    expect(() => buildBoostPaymentMetadata('pro', 7, 1, 'building', hostId)).toThrow(TypeError)
  })
})

describe('stored boost quote snapshot', () => {
  const packageId = '33333333-3333-4333-8333-333333333333'

  it('accepts the immutable server-authored fields used by callback recovery', () => {
    expect(
      parseBoostQuoteSnapshot({
        packageId,
        pricingVersion: 'v1',
        boostLevel: 'basic',
        durationDays: 14,
        unitCount: 20,
        chargedPriceJod: 9,
        itemName: 'ignored display value',
      }),
    ).toEqual({
      packageId,
      pricingVersion: 'v1',
      level: 'basic',
      durationDays: 14,
      unitCount: 20,
      chargedPriceJod: 9,
    })
  })

  it.each([
    null,
    [],
    {
      packageId: 'invalid',
      pricingVersion: 'v1',
      boostLevel: 'basic',
      durationDays: 7,
      unitCount: 1,
      chargedPriceJod: 2,
    },
    { packageId, pricingVersion: 'v2', boostLevel: 'basic', durationDays: 7, unitCount: 1, chargedPriceJod: 2 },
    { packageId, pricingVersion: 'v1', boostLevel: 'premium', durationDays: 7, unitCount: 1, chargedPriceJod: 2 },
    { packageId, pricingVersion: 'v1', boostLevel: 'basic', durationDays: 8, unitCount: 1, chargedPriceJod: 2 },
    { packageId, pricingVersion: 'v1', boostLevel: 'basic', durationDays: 7, unitCount: 0, chargedPriceJod: 2 },
    { packageId, pricingVersion: 'v1', boostLevel: 'basic', durationDays: 7, unitCount: 1, chargedPriceJod: 0 },
  ])('rejects an invalid or incomplete quote (%s)', (quote) => {
    expect(parseBoostQuoteSnapshot(quote)).toBeNull()
  })
})

describe('effective boost level', () => {
  const now = Date.parse('2026-07-17T00:00:00Z')

  it('returns only a supported, unexpired level', () => {
    expect(getEffectiveBoostLevel('pro', '2026-07-18T00:00:00Z', now)).toBe('pro')
    expect(getEffectiveBoostLevel('basic', '2026-07-18T00:00:00Z', now)).toBe('basic')
    expect(getEffectiveBoostLevel('pro', '2026-07-17T00:00:00Z', now)).toBeNull()
    expect(getEffectiveBoostLevel('premium', '2026-07-18T00:00:00Z', now)).toBeNull()
    expect(getEffectiveBoostLevel('basic', 'invalid-date', now)).toBeNull()
  })
})
