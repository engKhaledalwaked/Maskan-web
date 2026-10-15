import type { SupabaseClient } from '@supabase/supabase-js'
import { normalizeJordanPhone } from './helpers'
import { parsePositiveLocalizedNumber } from '../../shared/numericInput'
import type { ListingQuota } from '../../shared/listingQuota'

export type { ListingQuota }

export type RentalType = 'daily' | 'weekly' | 'monthly' | 'yearly'
export type ListingStatus = 'published' | 'expired' | 'suspended'

const RENTAL_TYPES: RentalType[] = ['daily', 'weekly', 'monthly', 'yearly']
export const LISTING_CATEGORIES = ['residential', 'student', 'tourist']

/** A building is public while active (not suspended by staff) and its listing window is open. */
export function listingStatus(row: { is_active?: boolean | null; listing_expires_at?: string | null }): ListingStatus {
  if (row.is_active === false) return 'suspended'
  if (!row.listing_expires_at || new Date(row.listing_expires_at).getTime() > Date.now()) return 'published'
  return 'expired'
}

/**
 * Restricts a buildings query to publicly listed rows. Applied explicitly even
 * though RLS does the same, because owners' own expired rows are visible to them
 * through RLS and must not leak into public results.
 */
export function onlyPublicListings<T extends { eq: any; or: any }>(query: T): T {
  return query
    .eq('is_active', true)
    .or(`listing_expires_at.is.null,listing_expires_at.gt."${new Date().toISOString()}"`)
}

function mapQuota(raw: any): ListingQuota {
  return {
    limit: Number(raw.limit),
    used: Number(raw.used),
    remaining: Number(raw.remaining),
    resetsAt: raw.resets_at ?? null,
  }
}

export async function getListingQuota(supabase: SupabaseClient): Promise<ListingQuota | null> {
  const { data, error } = await supabase.rpc('listing_quota_status')
  return error || !data ? null : mapQuota(data)
}

const QUOTA_REACHED_ERROR = {
  code: 'LISTING_QUOTA_REACHED',
  message: 'وصلت إلى الحد الشهري لنشر الإعلانات في خطتك',
}

/**
 * Early quota check before creating records (publish_listing re-checks atomically).
 * Returns the error to send, or null when a publish slot is left.
 */
export async function quotaExhaustedError(supabase: SupabaseClient) {
  const quota = await getListingQuota(supabase)
  return quota && quota.remaining === 0 ? QUOTA_REACHED_ERROR : null
}

const PUBLISH_ERRORS: Record<string, { code: string; message: string }> = {
  listing_quota_reached: QUOTA_REACHED_ERROR,
  listing_already_published: { code: 'LISTING_ALREADY_PUBLISHED', message: 'الإعلان منشور حالياً' },
  listing_suspended: { code: 'LISTING_SUSPENDED', message: 'الإعلان موقوف من الإدارة ولا يمكن نشره' },
  listing_not_found: { code: 'NOT_FOUND', message: 'الإعلان غير موجود' },
  host_required: { code: 'FORBIDDEN', message: 'هذه العملية متاحة لأصحاب العقارات فقط' },
}

export type PublishResult =
  | { ok: true; publishedAt: string; expiresAt: string; quota: ListingQuota }
  | { ok: false; code: string; message: string }

/** Publishes or republishes a listing for 30 days, consuming one monthly quota slot. */
export async function publishListing(supabase: SupabaseClient, buildingId: string): Promise<PublishResult> {
  const { data, error } = await supabase.rpc('publish_listing', { p_building_id: buildingId })
  if (error) {
    const known = PUBLISH_ERRORS[error.message]
    return known ? { ok: false, ...known } : { ok: false, code: 'PUBLISH_FAILED', message: 'تعذر نشر الإعلان' }
  }
  return { ok: true, publishedAt: data.published_at, expiresAt: data.expires_at, quota: mapQuota(data.quota || {}) }
}

export interface ListingInput {
  name: string
  description: string
  category: string
  addressText: string
  city: string
  latitude: number | null
  longitude: number | null
  contactPhone: string
  images: string[]
  isSingleUnit: boolean
  floors: Array<{ floorNumber: number; floorLabel: string; unitCount: number }>
  rentalTypes: RentalType[]
  prices: Record<RentalType, number | null>
  bedrooms: number
  bathrooms: number
  areaSqm: number | null
  amenities: string[]
}

/** Validates the owner's "add property" form body. */
export function parseListingInput(body: any): { input: ListingInput | null; errors: Record<string, string[]> } {
  const errors: Record<string, string[]> = {}
  const rentalTypes = normalizeRentalTypes(body.rentalTypes)
  const parsedPrices = parsePrices(body.prices)

  if (!body.name || String(body.name).trim().length > 100) {
    errors.name = ['اسم العقار مطلوب ويجب ألا يتجاوز 100 حرف']
  }
  if (!body.description) errors.description = ['وصف العقار مطلوب']
  if (!LISTING_CATEGORIES.includes(body.category)) errors.category = ['نوع العقار مطلوب']
  if (!body.addressText && !body.city) errors.addressText = ['موقع العقار مطلوب']
  if (!body.contactPhone) errors.contactPhone = ['رقم التواصل مطلوب']
  if (!rentalTypes.length) errors.rentalTypes = ['اختر نوع إيجار واحد على الأقل']
  rentalTypes.forEach((type) => {
    if (parsedPrices[type] === null) errors[`price_${type}`] = ['السعر مطلوب لكل نوع إيجار محدد']
  })
  if (Object.keys(errors).length) return { input: null, errors }

  const category = String(body.category)
  const isSingleUnit = body.unitMode !== 'multiple'
  const images =
    Array.isArray(body.images) && body.images.length
      ? body.images.filter((image: unknown) => typeof image === 'string')
      : [defaultImageFor(category)]

  return {
    errors,
    input: {
      name: String(body.name).trim(),
      description: String(body.description).trim(),
      category,
      addressText: String(body.addressText || body.city || '').trim(),
      city: String(body.city || 'إربد').trim(),
      latitude: nullableNumber(body.latitude),
      longitude: nullableNumber(body.longitude),
      contactPhone: normalizeJordanPhone(String(body.contactPhone)),
      images,
      isSingleUnit,
      floors: isSingleUnit
        ? [
            {
              floorNumber: Number(body.singleFloorNumber || 0),
              floorLabel: String(body.singleFloorLabel || 'أرضي'),
              unitCount: 1,
            },
          ]
        : normalizeFloors(body.floors),
      rentalTypes,
      prices: parsedPrices,
      bedrooms: Number(body.bedrooms || 1),
      bathrooms: Number(body.bathrooms || 1),
      areaSqm: nullableNumber(body.areaSqm),
      amenities: Array.isArray(body.amenities) ? body.amenities : [],
    },
  }
}

/**
 * Creates the building, floors and units with the owner's client (so RLS and the
 * listing-field trigger apply). The building starts unpublished; call
 * publishListing afterwards.
 */
export async function createListingRecords(
  supabase: SupabaseClient,
  hostId: string,
  input: ListingInput,
): Promise<{ id: string } | { code: string; message: string }> {
  const { data: building, error: buildingError } = await supabase
    .from('buildings')
    .insert({
      host_id: hostId,
      name_ar: input.name,
      description_ar: input.description,
      category: input.category,
      address_text: input.addressText,
      latitude: input.latitude,
      longitude: input.longitude,
      city: input.city,
      contact_phone: input.contactPhone,
      images: input.images,
      main_image: input.images[0],
      is_single_unit: input.isSingleUnit,
      is_active: true,
      is_featured: false,
    })
    .select('id')
    .single()

  if (buildingError || !building) {
    return { code: 'CREATE_BUILDING_FAILED', message: 'تعذر إضافة العقار' }
  }

  for (const floorInput of input.floors) {
    const { data: floor, error: floorError } = await supabase
      .from('floors')
      .insert({
        building_id: building.id,
        floor_number: floorInput.floorNumber,
        floor_label: floorInput.floorLabel,
      })
      .select('id')
      .single()

    if (floorError || !floor) {
      return { code: 'CREATE_FLOOR_FAILED', message: 'تم إنشاء العقار لكن تعذر إنشاء الطوابق' }
    }

    const unitRows = Array.from({ length: floorInput.unitCount }, (_, index) => ({
      floor_id: floor.id,
      building_id: building.id,
      unit_number: input.isSingleUnit ? '1' : `${floorInput.floorNumber}-${index + 1}`,
      price_daily: input.prices.daily,
      price_weekly: input.prices.weekly,
      price_monthly: input.prices.monthly,
      price_yearly: input.prices.yearly,
      rental_types: input.rentalTypes,
      status: 'available',
      bedrooms: input.bedrooms,
      bathrooms: input.bathrooms,
      area_sqm: input.areaSqm,
      amenities: input.amenities,
    }))

    const { error: unitsError } = await supabase.from('units').insert(unitRows)
    if (unitsError) {
      return { code: 'CREATE_UNITS_FAILED', message: 'تم إنشاء العقار لكن تعذر إنشاء الشقق' }
    }
  }

  return { id: building.id }
}

export function parsePrices(raw: any): Record<RentalType, number | null> {
  const prices = raw || {}
  return {
    daily: parsePositiveLocalizedNumber(prices.daily),
    weekly: parsePositiveLocalizedNumber(prices.weekly),
    monthly: parsePositiveLocalizedNumber(prices.monthly),
    yearly: parsePositiveLocalizedNumber(prices.yearly),
  }
}

export function normalizeRentalTypes(value: unknown): RentalType[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is RentalType => RENTAL_TYPES.includes(item as RentalType))
}

export function defaultImageFor(category: string) {
  if (category === 'tourist') return '/images/sections/tourist-apartments-rooms.webp'
  if (category === 'student') return '/images/sections/student-housing.webp'
  return '/images/sections/residential-apartments.webp'
}

function normalizeFloors(value: unknown) {
  if (!Array.isArray(value) || !value.length) {
    return [{ floorNumber: 0, floorLabel: 'أرضي', unitCount: 1 }]
  }
  return value.map((item: any, index) => ({
    floorNumber: Number(item.floorNumber || index),
    floorLabel: String(item.floorLabel || item.floorNumber || index),
    unitCount: Math.max(1, Number(item.unitCount || 1)),
  }))
}

function nullableNumber(value: unknown) {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : null
}
