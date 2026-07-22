import { describe, expect, it } from 'vitest'
import { PROPERTY_CITY_OPTIONS } from '../../shared/cities'
import {
  DEMO_OWNER_ID,
  cloneDemoPropertySeeds,
  getPublicDemoCatalogCopy,
  isPublicDemoCatalogId,
} from '../../shared/demoProperties'
import {
  applyPropertyQueryFilters,
  fallbackProperties,
  getFallbackProperties,
  getFallbackPropertyById,
  matchesCity,
  normalizeCityName,
  selectFeaturedProperties,
  sortPropertiesByBoostPriority,
} from '../../server/utils/properties'

const categories = ['tourist', 'student', 'residential'] as const
const boostLevels = ['pro', 'basic', null] as const
const demoProperties = fallbackProperties

describe('local demo property catalogue', () => {
  it('contains two Pro, two Basic, and two organic properties in every category', () => {
    expect(demoProperties).toHaveLength(18)

    for (const category of categories) {
      const categoryProperties = demoProperties.filter((property) => property.category === category)
      expect(categoryProperties).toHaveLength(6)

      for (const level of boostLevels) {
        expect(categoryProperties.filter((property) => property.boostLevel === level)).toHaveLength(2)
      }
    }
  })

  it('assigns every property to the real demo host and keeps identifiers unique', () => {
    expect(new Set(demoProperties.map(({ ownerId }) => ownerId))).toEqual(new Set([DEMO_OWNER_ID]))
    expect(DEMO_OWNER_ID).toBe('22222222-2222-4222-8222-222222222222')
    expect(new Set(demoProperties.map(({ id }) => id)).size).toBe(18)
    expect(new Set(demoProperties.map(({ unitId }) => unitId)).size).toBe(18)
  })

  it('keeps the shared demo seed and server fallback catalogue identical', () => {
    const sharedCatalogue = cloneDemoPropertySeeds().map((seed) => ({
      ...seed,
      ownerId: DEMO_OWNER_ID,
      boosted: seed.boostLevel !== null,
      saved: false,
    }))
    expect(fallbackProperties).toEqual(sharedCatalogue)

    for (const category of categories) {
      expect(getFallbackProperties(category)).toEqual(
        sharedCatalogue.filter((property) => property.category === category),
      )
    }
  })

  it('returns isolated copies so UI mutations cannot corrupt later fallback reads', () => {
    const firstRead = getFallbackProperties('tourist')
    firstRead[0]!.location.city = 'مدينة معدلة'
    firstRead[0]!.images.push('/changed.png')
    firstRead[0]!.amenities.push('changed')
    firstRead[0]!.rentalTypes?.push('monthly')

    const nextRead = getFallbackProperties('tourist')
    expect(nextRead[0]!.location.city).not.toBe('مدينة معدلة')
    expect(nextRead[0]!.images).not.toContain('/changed.png')
    expect(nextRead[0]!.amenities).not.toContain('changed')

    const byId = getFallbackPropertyById(nextRead[0]!.id)
    expect(byId).toEqual(nextRead[0])
    expect(byId).not.toBe(nextRead[0])
  })

  it('provides varied cities, districts, prices, and all rental periods', () => {
    expect(new Set(demoProperties.map(({ location }) => location.city)).size).toBeGreaterThanOrEqual(8)
    expect(new Set(demoProperties.map(({ location }) => location.district)).size).toBe(18)
    expect(new Set(demoProperties.map(({ price }) => price)).size).toBeGreaterThanOrEqual(15)
    expect(new Set(demoProperties.flatMap(({ rentalTypes }) => rentalTypes))).toEqual(
      new Set(['daily', 'weekly', 'monthly', 'yearly']),
    )
  })

  it('makes every demo city directly selectable in the location filter', () => {
    const selectableCities = new Set(
      PROPERTY_CITY_OPTIONS.map(({ value }) => normalizeCityName(value)),
    )

    expect(demoProperties.every(({ location }) =>
      selectableCities.has(normalizeCityName(location.city)),
    )).toBe(true)
  })

  it('replaces legacy QA tier names with natural bilingual tenant copy', () => {
    const id = 'd3100000-0000-4000-8000-000000000018'
    const arabic = getPublicDemoCatalogCopy(id, 'residential', 'ar')
    const english = getPublicDemoCatalogCopy(id, 'residential', 'en')

    expect(arabic?.name).toBe('شقة واسعة في حي الأمير حسن')
    expect(english?.name).toBe('Spacious apartment in Prince Hassan district')
    expect(`${arabic?.name} ${arabic?.description}`).not.toMatch(/برو|أساسي|عادي/)
    expect(`${english?.name} ${english?.description}`).not.toMatch(/\b(?:Pro|Basic|Organic)\b/i)
    expect(isPublicDemoCatalogId(id)).toBe(true)
    expect(isPublicDemoCatalogId('real-property')).toBe(false)
    expect(getPublicDemoCatalogCopy('real-property', 'residential', 'en')).toBeNull()
  })
})

describe('demo property filters and ordering', () => {
  it('normalizes the supported Arabic and English city names', () => {
    expect(normalizeCityName('عمّان')).toBe('amman')
    expect(normalizeCityName('Amman')).toBe('amman')
    expect(normalizeCityName('إربد')).toBe('irbid')
    expect(normalizeCityName('Irbid')).toBe('irbid')
    expect(normalizeCityName('العقبة')).toBe('aqaba')
    expect(matchesCity('العقبة', 'Aqaba')).toBe(true)
    expect(matchesCity('إربد', 'Amman')).toBe(false)
  })

  it('filters Arabic fallback cities using the English values sent by the UI', () => {
    const amman = applyPropertyQueryFilters(fallbackProperties, { city: 'Amman' })
    const irbid = applyPropertyQueryFilters(fallbackProperties, { city: 'Irbid' })
    const aqaba = applyPropertyQueryFilters(fallbackProperties, { city: 'Aqaba' })

    expect(amman).toHaveLength(4)
    expect(irbid).toHaveLength(3)
    expect(aqaba).toHaveLength(2)
    expect(amman.every(({ location }) => matchesCity(location.city, 'Amman'))).toBe(true)
  })

  it('combines city, rental period, price, and boost filters', () => {
    const filtered = applyPropertyQueryFilters(fallbackProperties, {
      city: 'Amman',
      rentalType: 'weekly',
      minPrice: '٥٠',
      maxPrice: '١٠٠',
    })
    const boosted = applyPropertyQueryFilters(fallbackProperties, { boosted: 'true' })

    expect(filtered.map(({ id }) => id).sort()).toEqual([
      'demo-student-organic-2',
      'demo-tourist-pro-2',
    ])
    expect(boosted).toHaveLength(12)
    expect(boosted.every(({ boosted: isBoosted }) => isBoosted)).toBe(true)
  })

  it('sorts the complete catalogue as Pro, Basic, then organic', () => {
    const sorted = sortPropertiesByBoostPriority(fallbackProperties)
    expect(sorted.slice(0, 6).every(({ boostLevel }) => boostLevel === 'pro')).toBe(true)
    expect(sorted.slice(6, 12).every(({ boostLevel }) => boostLevel === 'basic')).toBe(true)
    expect(sorted.slice(12).every(({ boostLevel }) => boostLevel === null)).toBe(true)
  })

  it('feeds the home spotlight from all six Pro demo properties', () => {
    const featured = selectFeaturedProperties(fallbackProperties, 4, '2026-07-17')
    expect(featured.level).toBe('pro')
    expect(featured.total).toBe(6)
    expect(featured.properties).toHaveLength(4)
    expect(featured.properties.every(({ boostLevel }) => boostLevel === 'pro')).toBe(true)
  })
})
