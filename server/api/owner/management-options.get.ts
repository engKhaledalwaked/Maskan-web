import { getSupabaseClient } from '../../utils/supabase'
import { getCurrentUser } from '../../utils/auth'
import { errorResponse, successResponse, unauthorizedResponse } from '../../utils/helpers'
import { getOwnerManagementEntitlements } from '../../utils/owner-subscription'
import { resolveOwnerImage } from '../../utils/owner-images'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)
  if (!user) return unauthorizedResponse()

  const [buildingsResult, managedResult, entitlements, changeRequestResult] = await Promise.all([
    supabase
      .from('buildings')
      .select(`
        id, name_ar, category, city, address_text, main_image, images, created_at,
        units (id, unit_number, status, bedrooms, bathrooms, created_at)
      `)
      .eq('host_id', user.id)
      .order('created_at', { ascending: true }),
    supabase.from('managed_units').select('unit_id').eq('host_id', user.id),
    getOwnerManagementEntitlements(supabase, user.id),
    supabase
      .from('managed_unit_change_requests')
      .select('id, status, reason, requested_unit_ids, review_notes, created_at, updated_at')
      .eq('host_id', user.id)
      .in('status', ['submitted', 'in_review', 'escalated'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ])

  if (buildingsResult.error) {
    return errorResponse('MANAGEMENT_OPTIONS_FAILED', 'تعذر جلب الشقق')
  }
  const managementStorageAvailable = !managedResult.error
  if (managedResult.error) {
    const migrationMissing = managedResult.error.code === '42P01'
      || managedResult.error.code === 'PGRST205'
      || managedResult.error.message.includes('managed_units')
    if (!migrationMissing) {
      return errorResponse('MANAGED_UNITS_FETCH_FAILED', 'تعذر جلب الشقق المحددة ضمن الخطة')
    }
  }

  const buildings = buildingsResult.data
  const managed = managedResult.data || []

  const managedIds = new Set((managed || []).map((row: any) => row.unit_id))
  const properties = (buildings || []).map((building: any) => ({
    id: building.id,
    name: building.name_ar,
    city: building.city,
    address: building.address_text,
    image: resolveOwnerImage(
      building.main_image || building.images?.[0],
      building.category,
      building.id,
    ),
    units: (Array.isArray(building.units) ? building.units : [])
      .sort((a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      .map((unit: any) => ({
        id: unit.id,
        unitNumber: unit.unit_number,
        status: unit.status,
        bedrooms: Number(unit.bedrooms || 0),
        bathrooms: Number(unit.bathrooms || 0),
        managed: managedIds.has(unit.id),
      })),
  }))

  return successResponse({
    properties,
    subscription: entitlements,
    managementStorageAvailable,
    activeChangeRequest: changeRequestResult.data
      ? {
          id: changeRequestResult.data.id,
          status: changeRequestResult.data.status,
          reason: changeRequestResult.data.reason,
          requestedUnitIds: changeRequestResult.data.requested_unit_ids || [],
          reviewNotes: changeRequestResult.data.review_notes,
          createdAt: changeRequestResult.data.created_at,
          updatedAt: changeRequestResult.data.updated_at,
        }
      : null,
  })
})
