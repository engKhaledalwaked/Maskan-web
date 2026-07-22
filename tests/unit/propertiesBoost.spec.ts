import { describe, expect, it } from 'vitest'
import {
  mapBuildingToProperty,
  rotatePropertiesForKey,
  selectFeaturedProperties,
  sortPropertiesByBoostPriority,
} from '../../server/utils/properties'

describe('property boost ordering', () => {
  it('always orders Pro, then Basic, then organic before secondary ranking', () => {
    const properties = [
      { id: 'organic-high', boostLevel: null, rating: 5, createdAt: '2026-07-17' },
      { id: 'basic-low', boostLevel: 'basic', rating: 1, createdAt: '2026-07-15' },
      { id: 'pro-low', boostLevel: 'pro', rating: 1, createdAt: '2026-07-14' },
      { id: 'basic-high', boostLevel: 'basic', rating: 5, createdAt: '2026-07-16' },
      { id: 'pro-high', boostLevel: 'pro', rating: 5, createdAt: '2026-07-13' },
    ]

    expect(sortPropertiesByBoostPriority(properties).map(({ id }) => id)).toEqual([
      'pro-high',
      'pro-low',
      'basic-high',
      'basic-low',
      'organic-high',
    ])
  })

  it('maps only unexpired database boosts to an effective level', () => {
    const future = mapBuildingToProperty({
      id: 'future',
      boost_level: 'pro',
      boost_expires_at: '2099-01-01T00:00:00Z',
      units: [],
    })
    const expired = mapBuildingToProperty({
      id: 'expired',
      boost_level: 'pro',
      boost_expires_at: '2020-01-01T00:00:00Z',
      units: [],
    })

    expect(future).toMatchObject({ boosted: true, boostLevel: 'pro' })
    expect(expired).toMatchObject({ boosted: false, boostLevel: null, boostExpiresAt: null })
  })

  it('selects the first available unit deterministically for price and filters', () => {
    const property = mapBuildingToProperty({
      id: 'ordered-units',
      units: [
        { id: 'z', unit_number: 'A10', status: 'available', price_monthly: 300, rental_types: ['monthly'] },
        { id: 'occupied', unit_number: 'A00', status: 'occupied', price_monthly: 50, rental_types: ['monthly'] },
        { id: 'a', unit_number: 'A02', status: 'available', price_monthly: 120, rental_types: ['monthly'] },
      ],
    })

    expect(property).toMatchObject({
      unitId: 'a',
      price: 120,
      priceLabel: 'per_month',
      availability: 'available',
    })
  })
})

describe('featured property selection', () => {
  const properties = [
    { id: 'pro-a', boostLevel: 'pro' },
    { id: 'basic-a', boostLevel: 'basic' },
    { id: 'pro-b', boostLevel: 'pro' },
    { id: 'basic-b', boostLevel: 'basic' },
    { id: 'organic', boostLevel: null },
  ]

  it('returns Pro only whenever at least one active Pro candidate exists', () => {
    const selection = selectFeaturedProperties(properties, 10, '2026-07-17')
    expect(selection.level).toBe('pro')
    expect(selection.total).toBe(2)
    expect(selection.properties.map(({ boostLevel }) => boostLevel)).toEqual(['pro', 'pro'])
  })

  it('does not fill the home selection from lower placement levels', () => {
    const withoutPro = properties.filter(({ boostLevel }) => boostLevel !== 'pro')
    const selection = selectFeaturedProperties(withoutPro, 10, '2026-07-17')
    expect(selection).toEqual({
      level: null,
      total: 0,
      properties: [],
    })
  })

  it('returns an empty result without a top-level candidate', () => {
    expect(selectFeaturedProperties([{ id: 'organic', boostLevel: null }], 6, 'day')).toEqual({
      level: null,
      total: 0,
      properties: [],
    })
  })

  it('applies the limit after a deterministic rotation', () => {
    const first = selectFeaturedProperties(properties, 1, '2026-07-17')
    const repeated = selectFeaturedProperties([...properties].reverse(), 1, '2026-07-17')
    expect(first.properties).toHaveLength(1)
    expect(repeated).toEqual(first)
  })

  it('keeps rotation stable for a key regardless of source order', () => {
    const source = [{ id: 'c' }, { id: 'a' }, { id: 'b' }]
    expect(rotatePropertiesForKey(source, '2026-07-17')).toEqual(
      rotatePropertiesForKey([...source].reverse(), '2026-07-17'),
    )
  })
})
