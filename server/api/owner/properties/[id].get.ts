import { getSupabaseClient } from '../../../utils/supabase'
import { getCurrentUser } from '../../../utils/auth'
import { errorResponse, notFoundResponse, successResponse, unauthorizedResponse } from '../../../utils/helpers'
import { resolveOwnerImage } from '../../../utils/owner-images'
import { getEffectiveManagedUnitIds, getOwnerManagementEntitlements } from '../../../utils/owner-subscription'
import { getEffectiveBoostLevel } from '../../../../shared/boostPricing'
import { listingStatus } from '../../../utils/listings'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)
  if (!user) return unauthorizedResponse()

  const propertyId = getRouterParam(event, 'id')
  if (!propertyId) return notFoundResponse('العقار')

  const { data: building, error: buildingError } = await supabase
    .from('buildings')
    .select(
      'id, host_id, name_ar, description_ar, category, address_text, city, contact_phone, main_image, images, boost_level, boost_expires_at, avg_rating, is_active, published_at, listing_expires_at',
    )
    .eq('id', propertyId)
    .eq('host_id', user.id)
    .maybeSingle()

  if (buildingError) return errorResponse('PROPERTY_FETCH_FAILED', 'تعذر جلب العقار')
  if (!building) return notFoundResponse('العقار')

  const [entitlements, unitsResult, floorsResult] = await Promise.all([
    getOwnerManagementEntitlements(supabase, user.id),
    supabase
      .from('units')
      .select(
        'id, floor_id, unit_number, status, bedrooms, bathrooms, area_sqm, rental_types, price_daily, price_weekly, price_monthly, price_yearly',
      )
      .eq('building_id', building.id)
      .order('unit_number', { ascending: true }),
    supabase.from('floors').select('id, floor_number, floor_label').eq('building_id', building.id),
  ])

  if (unitsResult.error) return errorResponse('UNITS_FETCH_FAILED', 'تعذر جلب شقق العقار')

  const units = unitsResult.data || []
  const unitIds = units.map((unit) => unit.id)
  const floorMap = new Map((floorsResult.data || []).map((floor) => [floor.id, floor]))

  let managedIds = new Set<string>()
  let bookings: any[] = []
  const tenantContacts = new Map<string, { phone: string | null; email: string | null }>()
  if (unitIds.length) {
    const [managedResult, bookingsResult] = await Promise.all([
      getEffectiveManagedUnitIds(supabase, user.id, entitlements.unitSelectionLimit),
      supabase
        .from('bookings')
        .select(
          'id, unit_id, start_date, end_date, total_price, rental_type, status, created_at, tenant_id, tenant:profiles!bookings_tenant_id_fkey(first_name, last_name, avatar_url)',
        )
        .in('unit_id', unitIds)
        .order('created_at', { ascending: false }),
    ])
    managedIds = managedResult.unitIds
    bookings = bookingsResult.data || []
    const tenantIds = [...new Set(bookings.map((booking) => booking.tenant_id).filter(Boolean))]
    if (tenantIds.length) {
      const { data: contacts } = await supabase.rpc('host_booking_tenant_contacts', { p_tenant_ids: tenantIds })
      for (const contact of (contacts || []) as any[]) tenantContacts.set(contact.id, contact)
    }
  }

  const mappedUnits = units.map((unit) => {
    const managed = managedIds.has(unit.id)
    const unitBookings = bookings.filter((booking) => booking.unit_id === unit.id)
    const activeBooking =
      unitBookings.find((booking) => booking.status === 'confirmed') ||
      unitBookings.find((booking) => booking.status === 'pending') ||
      null
    const tenant = activeBooking
      ? Array.isArray(activeBooking.tenant)
        ? activeBooking.tenant[0]
        : activeBooking.tenant
      : null
    const floor = floorMap.get(unit.floor_id)
    const revenue = entitlements.advancedAccess
      ? unitBookings
          .filter((booking) => ['confirmed', 'completed'].includes(booking.status))
          .reduce((sum, booking) => sum + Number(booking.total_price || 0), 0)
      : null

    return {
      id: unit.id,
      unitNumber: unit.unit_number || null,
      floor: floor?.floor_label || floor?.floor_number || 0,
      status: unit.status,
      bedrooms: unit.bedrooms,
      bathrooms: unit.bathrooms,
      area: Number(unit.area_sqm || 0),
      managed,
      rentalTypes: Array.isArray(unit.rental_types) ? unit.rental_types : [],
      prices: {
        daily: unit.price_daily ? Number(unit.price_daily) : null,
        weekly: unit.price_weekly ? Number(unit.price_weekly) : null,
        monthly: unit.price_monthly ? Number(unit.price_monthly) : null,
        yearly: unit.price_yearly ? Number(unit.price_yearly) : null,
      },
      management: managed
        ? {
            tenant: tenant
              ? {
                  name: [tenant.first_name, tenant.last_name].filter(Boolean).join(' ') || '—',
                  phone: tenantContacts.get(activeBooking.tenant_id)?.phone || '—',
                  email: tenantContacts.get(activeBooking.tenant_id)?.email || null,
                  avatar: tenant.avatar_url || null,
                }
              : null,
            rentalType: activeBooking?.rental_type || null,
            startDate: activeBooking?.start_date || null,
            endDate: activeBooking?.end_date || null,
            rentAmount: activeBooking ? Number(activeBooking.total_price || 0) : null,
            bookingStatus: activeBooking?.status || null,
          }
        : null,
      advanced:
        managed && entitlements.advancedAccess
          ? {
              totalRevenue: revenue,
              complaints: [],
            }
          : null,
    }
  })

  const managedBookings = bookings.filter((booking) => managedIds.has(booking.unit_id))
  const currentMonth = new Date().toISOString().slice(0, 7)
  const currentMonthRevenue = entitlements.advancedAccess
    ? managedBookings
        .filter(
          (booking) =>
            ['confirmed', 'completed'].includes(booking.status) && String(booking.created_at).startsWith(currentMonth),
        )
        .reduce((sum, booking) => sum + Number(booking.total_price || 0), 0)
    : null
  const boostLevel = getEffectiveBoostLevel(building.boost_level, building.boost_expires_at)

  return successResponse({
    property: {
      id: building.id,
      name: building.name_ar,
      description: building.description_ar || '',
      contactPhone: building.contact_phone || '',
      images: Array.isArray(building.images) ? building.images : [],
      category: building.category,
      city: building.city,
      address: building.address_text,
      image: resolveOwnerImage(building.main_image || building.images?.[0], building.category, building.id),
      featured: Boolean(boostLevel),
      boostLevel,
      boostExpiresAt: boostLevel ? building.boost_expires_at : null,
      rating: Number(building.avg_rating || 0),
      units: mappedUnits,
      unitsCount: units.length,
      availableUnits: units.filter((unit) => unit.status === 'available').length,
      occupiedUnits: units.filter((unit) => unit.status === 'occupied').length,
      currentMonthRevenue,
      listing: {
        status: listingStatus(building),
        publishedAt: building.published_at || null,
        expiresAt: building.listing_expires_at || null,
      },
    },
    subscription: entitlements,
  })
})
