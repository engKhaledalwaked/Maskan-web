import { parseLocalizedNumber } from '../../shared/numericInput'
import { type BoostLevel, getEffectiveBoostLevel } from '../../shared/boostPricing'
import { matchesCity, normalizeCityName } from '../../shared/cities'
import { DEMO_OWNER_ID, cloneDemoPropertySeeds, getPublicDemoCatalogCopy } from '../../shared/demoProperties'

export { matchesCity, normalizeCityName }

export const buildingSelect = `
  id,
  host_id,
  name_ar,
  name_en,
  description_ar,
  description_en,
  category,
  address_text,
  city,
  contact_phone,
  main_image,
  images,
  boost_level,
  boost_expires_at,
  avg_rating,
  review_count,
  created_at,
  updated_at,
  units (
    id,
    unit_number,
    price_daily,
    price_weekly,
    price_monthly,
    price_yearly,
    rental_types,
    bedrooms,
    bathrooms,
    area_sqm,
    amenities,
    status,
    is_locked
  )
`

export const defaultPropertyImages: Record<string, string> = {
  tourist: '/images/sections/tourist-apartments-rooms.webp',
  student: '/images/sections/student-housing.webp',
  residential: '/images/sections/residential-apartments.webp',
}

export const fallbackProperties = cloneDemoPropertySeeds().map((seed) => ({
  ...seed,
  ownerId: DEMO_OWNER_ID,
  boosted: seed.boostLevel !== null,
  saved: false,
}))

export function getFallbackProperties(category?: string) {
  const source = category ? fallbackProperties.filter((property) => property.category === category) : fallbackProperties

  return source.map((property) => ({
    ...property,
    location: { ...property.location },
    images: [...property.images],
    rentalTypes: [...property.rentalTypes],
    amenities: [...property.amenities],
  }))
}

export function getFallbackPropertyById(id?: string) {
  const property = fallbackProperties.find((item) => item.id === id)
  if (!property) return null

  return {
    ...property,
    location: { ...property.location },
    images: [...property.images],
    rentalTypes: [...property.rentalTypes],
    amenities: [...property.amenities],
  }
}

export function isDatabaseSchemaMissingError(error: any) {
  return error?.code === 'PGRST205' || String(error?.message || '').includes('Could not find the table')
}

export function applyPropertyQueryFilters(properties: any[], query: Record<string, any>) {
  const minPrice = parseLocalizedNumber(query.minPrice, { min: 0 })
  const maxPrice = parseLocalizedNumber(query.maxPrice, { min: 0 })

  return properties.filter((property) => {
    if (minPrice !== null && property.price < minPrice) return false
    if (maxPrice !== null && property.price > maxPrice) return false
    if (query.boosted === 'true' && !property.boosted) return false
    if (query.rentalType && !property.rentalTypes?.includes(String(query.rentalType))) return false
    if (query.city && !matchesCity(property.location?.city, query.city)) return false
    return true
  })
}

export function mapBuildingToProperty(building: Record<string, any>) {
  const units = Array.isArray(building.units) ? [...building.units].sort(compareUnitsForDisplay) : []
  const displayUnit = units.find((unit) => unit.status === 'available') || units[0] || {}
  const priceInfo = pickDisplayPrice(displayUnit)
  const images = Array.isArray(building.images) ? building.images : []
  const imageList = building.main_image
    ? [building.main_image, ...images.filter((image: string) => image !== building.main_image)]
    : images
  const fallbackImage = defaultPropertyImages[building.category] || defaultPropertyImages.residential
  const boostLevel = getEffectiveBoostLevel(building.boost_level, building.boost_expires_at)

  return {
    id: building.id,
    unitId: displayUnit.id,
    name: building.name_ar || building.name_en || '',
    description: building.description_ar || building.description_en || '',
    location: {
      city: building.city || '',
      address: building.address_text || '',
    },
    price: priceInfo.price,
    priceLabel: priceInfo.label,
    category: building.category,
    images: imageList.length ? imageList : [fallbackImage],
    contactPhone: building.contact_phone || '',
    rentalTypes: getRentalTypes(displayUnit),
    prices: {
      daily: displayUnit.price_daily ? Number(displayUnit.price_daily) : null,
      weekly: displayUnit.price_weekly ? Number(displayUnit.price_weekly) : null,
      monthly: displayUnit.price_monthly ? Number(displayUnit.price_monthly) : null,
      yearly: displayUnit.price_yearly ? Number(displayUnit.price_yearly) : null,
    },
    availability: getAvailability(displayUnit),
    bedrooms: displayUnit.bedrooms,
    bathrooms: displayUnit.bathrooms,
    area: displayUnit.area_sqm,
    amenities: displayUnit.amenities || [],
    ownerId: building.host_id,
    boosted: Boolean(boostLevel),
    boostLevel,
    boostExpiresAt: boostLevel ? building.boost_expires_at : null,
    saved: false,
    rating: Number(building.avg_rating || 0),
    reviewCount: Number(building.review_count || 0),
    createdAt: building.created_at,
    updatedAt: building.updated_at,
  }
}

export function localizeBuildingProperty(building: Record<string, any>, requestedLocale: unknown) {
  const property = mapBuildingToProperty(building)
  const useEnglish = String(requestedLocale || '')
    .toLowerCase()
    .startsWith('en')
  const publicDemoCopy = getPublicDemoCatalogCopy(building.id, building.category, requestedLocale)

  return {
    ...property,
    name:
      publicDemoCopy?.name ||
      (useEnglish
        ? building.name_en || building.name_ar || property.name
        : building.name_ar || building.name_en || property.name),
    description:
      publicDemoCopy?.description ||
      (useEnglish
        ? building.description_en || building.description_ar || property.description
        : building.description_ar || building.description_en || property.description),
  }
}

function compareUnitsForDisplay(left: Record<string, any>, right: Record<string, any>): number {
  const availabilityDifference = Number(left.status !== 'available') - Number(right.status !== 'available')
  if (availabilityDifference) return availabilityDifference

  return String(left.unit_number || left.id || '').localeCompare(
    String(right.unit_number || right.id || ''),
    undefined,
    { numeric: true, sensitivity: 'base' },
  )
}

export function getBoostLevelRank(level: unknown): number {
  if (level === 'pro') return 2
  if (level === 'basic') return 1
  return 0
}

export function comparePropertiesByBoostPriority(left: any, right: any): number {
  const rankDifference = getBoostLevelRank(right?.boostLevel) - getBoostLevelRank(left?.boostLevel)
  if (rankDifference) return rankDifference

  const ratingDifference = Number(right?.rating || 0) - Number(left?.rating || 0)
  if (ratingDifference) return ratingDifference

  const createdDifference = Date.parse(String(right?.createdAt || '')) - Date.parse(String(left?.createdAt || ''))
  if (Number.isFinite(createdDifference) && createdDifference) return createdDifference

  return String(left?.id || '').localeCompare(String(right?.id || ''))
}

export function sortPropertiesByBoostPriority<T>(properties: T[]): T[] {
  return [...properties].sort(comparePropertiesByBoostPriority)
}

export function rotatePropertiesForKey<T extends { id?: unknown }>(properties: T[], rotationKey: string): T[] {
  if (properties.length < 2) return [...properties]

  const stableSource = [...properties].sort((left, right) =>
    String(left.id || '').localeCompare(String(right.id || '')),
  )
  const start = stableHash(rotationKey) % stableSource.length
  return [...stableSource.slice(start), ...stableSource.slice(0, start)]
}

export function selectFeaturedProperties<T extends { id?: unknown; boostLevel?: unknown }>(
  properties: T[],
  limit: number,
  rotationKey: string,
): { level: BoostLevel | null; total: number; properties: T[] } {
  const candidates = properties.filter((property) => property.boostLevel === 'pro')
  const safeLimit = Number.isSafeInteger(limit) && limit > 0 ? limit : 1

  return {
    level: candidates.length ? 'pro' : null,
    total: candidates.length,
    properties: rotatePropertiesForKey(candidates, rotationKey).slice(0, safeLimit),
  }
}

function stableHash(value: string): number {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function pickDisplayPrice(unit: Record<string, any>) {
  if (unit.price_monthly) return { price: Number(unit.price_monthly), label: 'per_month' }
  if (unit.price_daily) return { price: Number(unit.price_daily), label: 'per_day' }
  if (unit.price_weekly) return { price: Number(unit.price_weekly), label: 'per_week' }
  if (unit.price_yearly) return { price: Number(unit.price_yearly), label: 'per_year' }
  return { price: 0, label: 'per_month' }
}

function getRentalTypes(unit: Record<string, any>) {
  const explicitTypes = Array.isArray(unit.rental_types) ? unit.rental_types : []
  if (explicitTypes.length) {
    return explicitTypes.filter((type: string) => ['daily', 'weekly', 'monthly', 'yearly'].includes(type))
  }

  return [
    unit.price_daily ? 'daily' : null,
    unit.price_weekly ? 'weekly' : null,
    unit.price_monthly ? 'monthly' : null,
    unit.price_yearly ? 'yearly' : null,
  ].filter(Boolean)
}

function getAvailability(unit: Record<string, any>) {
  if (!unit || !Object.keys(unit).length) return 'unknown'
  if (unit.is_locked) return 'locked'
  return unit.status || 'unknown'
}
