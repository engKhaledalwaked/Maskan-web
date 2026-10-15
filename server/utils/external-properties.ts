import type { SupabaseClient } from '@supabase/supabase-js'
import { phoneLookupCandidates } from './helpers'
import {
  createListingRecords,
  defaultImageFor,
  quotaExhaustedError,
  publishListing,
  type ListingInput,
  type RentalType,
} from './listings'
import { nextRentDueDate, type RentPeriod } from '../../shared/rentSchedule'

export type TenantStatus = 'none' | 'invited' | 'pending' | 'confirmed' | 'declined'

export const EXTERNAL_PROPERTY_COLUMNS =
  'id, host_id, title, category, city, address_text, photo_url, rent_amount, rent_period, rent_start_date, tenant_phone, tenant_id, invited_tenant_id, tenant_status, building_id, created_at'

/** Columns owners may select themselves (see the column grants in migration 028). */
export const OWNER_EXTERNAL_PROPERTY_COLUMNS =
  'id, host_id, title, category, city, address_text, photo_url, rent_amount, rent_period, rent_start_date, tenant_phone, tenant_status, building_id, created_at'

/** Owner-facing shape. Never includes the invited tenant's account id. */
export function mapExternalPropertyForOwner(row: any, today = ammanToday()) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    city: row.city,
    address: row.address_text,
    photo: row.photo_url || defaultImageFor(row.category),
    rentAmount: row.rent_amount === null ? null : Number(row.rent_amount),
    rentPeriod: row.rent_period as RentPeriod | null,
    rentStartDate: row.rent_start_date,
    nextPaymentDate: nextRentDueDate(row.rent_start_date, row.rent_period, today),
    tenantPhone: row.tenant_phone,
    tenantStatus: row.tenant_status as TenantStatus,
    buildingId: row.building_id,
    createdAt: row.created_at,
  }
}

export function ammanToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Amman' }).format(new Date())
}

/** Tenant-phone confirmation requests an owner may send per 24 hours (limits phone probing and spam). */
export const DAILY_CONFIRMATION_REQUESTS = 10

export async function canRequestTenantConfirmation(admin: SupabaseClient, hostId: string) {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const { count } = await admin
    .from('rental_confirmation_requests')
    .select('id', { count: 'exact', head: true })
    .eq('host_id', hostId)
    .gte('created_at', since)
  return (count || 0) < DAILY_CONFIRMATION_REQUESTS
}

/**
 * Asks the registered tenant owning `tenantPhone` to confirm the rental.
 * Uses the service client: tenant profiles are looked up across users.
 * Returns the resulting tenant status ('pending' when a tenant was notified,
 * 'invited' when no registered tenant has that number).
 */
export async function requestTenantConfirmation(
  admin: SupabaseClient,
  property: { id: string; host_id: string; title: string; tenant_phone: string | null },
  ownerName: string,
  { countTowardLimit = true } = {},
): Promise<TenantStatus> {
  if (!property.tenant_phone) return 'none'
  if (countTowardLimit) {
    await admin
      .from('rental_confirmation_requests')
      .insert({ host_id: property.host_id, tenant_phone: property.tenant_phone })
  }

  const { data: tenants } = await admin
    .from('profiles')
    .select('id')
    .in('phone', phoneLookupCandidates(property.tenant_phone))
    .eq('role', 'tenant')
    .eq('is_active', true)
    .neq('id', property.host_id)
    .limit(1)
  const tenantId = tenants?.[0]?.id as string | undefined

  if (!tenantId) {
    await admin.from('managed_external_properties').update({ tenant_status: 'invited' }).eq('id', property.id)
    return 'invited'
  }

  await admin
    .from('managed_external_properties')
    .update({ tenant_status: 'pending', invited_tenant_id: tenantId })
    .eq('id', property.id)

  await admin.rpc('create_notification', {
    p_user_id: tenantId,
    p_type: 'rental_confirmation',
    p_title_ar: 'هل أنت مستأجر هذا العقار؟',
    p_title_en: 'Are you renting this property?',
    p_body_ar: `${ownerName} أضاف «${property.title}» ويطلب تأكيد أنك المستأجر.`,
    p_body_en: `${ownerName} added “${property.title}” and asked you to confirm you are the tenant.`,
    p_link_url: null,
    p_related_id: property.id,
  })
  return 'pending'
}

/**
 * After a tenant registers, turns any "invited" rentals for their phone into
 * confirmation requests so they see them right away.
 */
export async function claimRentalInvitesForNewTenant(admin: SupabaseClient, phoneE164: string) {
  const { data: invites } = await admin
    .from('managed_external_properties')
    .select('id, host_id, title, tenant_phone')
    .eq('tenant_status', 'invited')
    .in('tenant_phone', phoneLookupCandidates(phoneE164))
  if (!invites?.length) return

  const hostIds = [...new Set(invites.map((invite) => invite.host_id))]
  const { data: hosts } = await admin.from('profiles').select('id, first_name, last_name').in('id', hostIds)
  const hostNames = new Map((hosts || []).map((host) => [host.id, displayName(host)]))

  for (const invite of invites) {
    // Already counted when the owner added the property.
    await requestTenantConfirmation(admin, invite, hostNames.get(invite.host_id) || 'مالك العقار', {
      countTowardLimit: false,
    })
  }
}

const RENT_PERIOD_TO_RENTAL_TYPE: Record<RentPeriod, RentalType> = {
  daily: 'daily',
  weekly: 'weekly',
  monthly: 'monthly',
}

/**
 * Creates and publishes a listing from an external property, using the
 * owner's client so the listing quota and RLS apply. Owners can refine the
 * generated description and details from "My listings".
 */
export async function publishExternalPropertyAsListing(
  supabase: SupabaseClient,
  admin: SupabaseClient,
  property: any,
  contactPhone: string,
): Promise<{ ok: true; buildingId: string; expiresAt: string } | { ok: false; code: string; message: string }> {
  if (property.building_id) {
    return { ok: false, code: 'ALREADY_LISTED', message: 'هذا العقار منشور كإعلان مسبقاً' }
  }
  if (!property.rent_amount || !property.rent_period) {
    return { ok: false, code: 'RENT_REQUIRED', message: 'أدخل قيمة الإيجار ونوعه لنشر العقار كإعلان' }
  }
  const quotaError = await quotaExhaustedError(supabase)
  if (quotaError) return { ok: false, ...quotaError }

  const rentalType = RENT_PERIOD_TO_RENTAL_TYPE[property.rent_period as RentPeriod]
  const location = [property.city, property.address_text].filter(Boolean).join(' — ')
  const input: ListingInput = {
    name: property.title,
    description: location ? `${property.title} في ${location}.` : property.title,
    category: property.category,
    addressText: property.address_text || property.city || '',
    city: property.city || '',
    latitude: null,
    longitude: null,
    contactPhone,
    images: [property.photo_url || defaultImageFor(property.category)],
    isSingleUnit: true,
    floors: [{ floorNumber: 0, floorLabel: 'أرضي', unitCount: 1 }],
    rentalTypes: [rentalType],
    prices: { daily: null, weekly: null, monthly: null, yearly: null, [rentalType]: Number(property.rent_amount) },
    bedrooms: 1,
    bathrooms: 1,
    areaSqm: null,
    amenities: [],
  }

  const created = await createListingRecords(supabase, property.host_id, input)
  if ('code' in created) return { ok: false, ...created }

  await admin.from('managed_external_properties').update({ building_id: created.id }).eq('id', property.id)

  const published = await publishListing(supabase, created.id)
  if (!published.ok) return { ok: false, code: published.code, message: published.message }
  return { ok: true, buildingId: created.id, expiresAt: published.expiresAt }
}

export function displayName(profile: { first_name?: string | null; last_name?: string | null } | null) {
  return [profile?.first_name, profile?.last_name].filter(Boolean).join(' ').trim()
}
