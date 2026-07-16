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
  boost_expires_at,
  avg_rating,
  review_count,
  created_at,
  updated_at,
  units (
    id,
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

const fallbackTimestamp = '2026-04-27T00:00:00.000Z'

export const fallbackProperties = [
  {
    id: 'demo-tourist-1',
    unitId: 'demo-tourist-unit-1',
    name: 'شاليه فاخر في العقبة',
    description: 'شاليه سياحي قريب من البحر ومناسب للإقامات القصيرة.',
    location: { city: 'العقبة', address: 'العقبة' },
    price: 85,
    priceLabel: 'per_day',
    category: 'tourist',
    images: [defaultPropertyImages.tourist],
    contactPhone: '+962791234567',
    rentalTypes: ['daily'],
    availability: 'available',
    bedrooms: 1,
    bathrooms: 1,
    area: 55,
    amenities: ['ac', 'parking'],
    ownerId: 'demo',
    boosted: true,
    saved: false,
    rating: 4.8,
    reviewCount: 18,
    createdAt: fallbackTimestamp,
    updatedAt: fallbackTimestamp,
  },
  {
    id: 'demo-student-1',
    unitId: 'demo-student-unit-1',
    name: 'سكن طلابي قرب اليرموك',
    description: 'سكن طلابي عملي قريب من الجامعة والخدمات الأساسية.',
    location: { city: 'إربد', address: 'قرب جامعة اليرموك' },
    price: 75,
    priceLabel: 'per_month',
    category: 'student',
    images: [defaultPropertyImages.student],
    contactPhone: '+962791234567',
    rentalTypes: ['monthly'],
    availability: 'available',
    bedrooms: 1,
    bathrooms: 1,
    area: 35,
    amenities: ['wifi'],
    ownerId: 'demo',
    boosted: false,
    saved: false,
    rating: 4.4,
    reviewCount: 9,
    createdAt: fallbackTimestamp,
    updatedAt: fallbackTimestamp,
  },
  {
    id: 'demo-residential-1',
    unitId: 'demo-residential-unit-1',
    name: 'شقة عائلية في عبدون',
    description: 'شقة سكنية واسعة ومناسبة للعائلات في منطقة هادئة.',
    location: { city: 'عمّان', address: 'عبدون' },
    price: 450,
    priceLabel: 'per_month',
    category: 'residential',
    images: [defaultPropertyImages.residential],
    contactPhone: '+962791234567',
    rentalTypes: ['monthly', 'yearly'],
    availability: 'available',
    bedrooms: 3,
    bathrooms: 2,
    area: 130,
    amenities: ['parking', 'elevator'],
    ownerId: 'demo',
    boosted: true,
    saved: false,
    rating: 4.7,
    reviewCount: 24,
    createdAt: fallbackTimestamp,
    updatedAt: fallbackTimestamp,
  },
  {
    id: 'demo-tourist-2',
    unitId: 'demo-tourist-unit-2',
    name: 'غرفة فندقية وسط البلد',
    description: 'غرفة مفروشة مناسبة للسياح وزوار وسط عمّان.',
    location: { city: 'عمّان', address: 'وسط البلد' },
    price: 45,
    priceLabel: 'per_day',
    category: 'tourist',
    images: [defaultPropertyImages.tourist],
    contactPhone: '+962791234567',
    rentalTypes: ['daily', 'weekly'],
    availability: 'available',
    bedrooms: 1,
    bathrooms: 1,
    area: 28,
    amenities: ['wifi', 'ac'],
    ownerId: 'demo',
    boosted: false,
    saved: false,
    rating: 4.2,
    reviewCount: 7,
    createdAt: fallbackTimestamp,
    updatedAt: fallbackTimestamp,
  },
  {
    id: 'demo-student-2',
    unitId: 'demo-student-unit-2',
    name: 'استوديو مفروش للطلاب',
    description: 'استوديو صغير ومفروش للطلاب في موقع قريب من المواصلات.',
    location: { city: 'عمّان', address: 'الجبيهة' },
    price: 150,
    priceLabel: 'per_month',
    category: 'student',
    images: [defaultPropertyImages.student],
    contactPhone: '+962791234567',
    rentalTypes: ['monthly'],
    availability: 'available',
    bedrooms: 1,
    bathrooms: 1,
    area: 40,
    amenities: ['wifi'],
    ownerId: 'demo',
    boosted: false,
    saved: false,
    rating: 4.1,
    reviewCount: 6,
    createdAt: fallbackTimestamp,
    updatedAt: fallbackTimestamp,
  },
  {
    id: 'demo-residential-2',
    unitId: 'demo-residential-unit-2',
    name: 'بيت مستقل في إربد',
    description: 'بيت مستقل بسعر مناسب للعائلات الصغيرة.',
    location: { city: 'إربد', address: 'المدينة' },
    price: 200,
    priceLabel: 'per_month',
    category: 'residential',
    images: [defaultPropertyImages.residential],
    contactPhone: '+962791234567',
    rentalTypes: ['monthly', 'yearly'],
    availability: 'available',
    bedrooms: 2,
    bathrooms: 1,
    area: 95,
    amenities: ['parking'],
    ownerId: 'demo',
    boosted: false,
    saved: false,
    rating: 4.3,
    reviewCount: 11,
    createdAt: fallbackTimestamp,
    updatedAt: fallbackTimestamp,
  },
]

export function getFallbackProperties(category?: string) {
  const source = category
    ? fallbackProperties.filter((property) => property.category === category)
    : fallbackProperties

  return source.map((property) => ({
    ...property,
    location: { ...property.location },
    images: [...property.images],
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
    amenities: [...property.amenities],
  }
}

export function isDatabaseSchemaMissingError(error: any) {
  return error?.code === 'PGRST205' || String(error?.message || '').includes('Could not find the table')
}

export function applyPropertyQueryFilters(properties: any[], query: Record<string, any>) {
  return properties.filter((property) => {
    if (query.minPrice && property.price < Number(query.minPrice)) return false
    if (query.maxPrice && property.price > Number(query.maxPrice)) return false
    if (query.boosted === 'true' && !property.boosted) return false
    if (query.rentalType && !property.rentalTypes?.includes(String(query.rentalType))) return false
    if (query.city) {
      const city = property.location?.city || ''
      if (!city.toLowerCase().includes(String(query.city).toLowerCase())) return false
    }
    return true
  })
}

export function mapBuildingToProperty(building: Record<string, any>) {
  const units = Array.isArray(building.units) ? building.units : []
  const displayUnit = units.find((unit) => unit.status === 'available') || units[0] || {}
  const priceInfo = pickDisplayPrice(displayUnit)
  const images = Array.isArray(building.images) ? building.images : []
  const imageList = building.main_image
    ? [building.main_image, ...images.filter((image: string) => image !== building.main_image)]
    : images
  const fallbackImage = defaultPropertyImages[building.category] || defaultPropertyImages.residential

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
    boosted: Boolean(building.boost_expires_at && new Date(building.boost_expires_at) > new Date()),
    saved: false,
    rating: Number(building.avg_rating || 0),
    reviewCount: Number(building.review_count || 0),
    createdAt: building.created_at,
    updatedAt: building.updated_at,
  }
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
