import { requireHost } from '../../../../utils/auth'
import { getSupabaseServiceClient } from '../../../../utils/supabase'
import { errorResponse, notFoundResponse, successResponse } from '../../../../utils/helpers'
import { EXTERNAL_PROPERTY_COLUMNS, publishExternalPropertyAsListing } from '../../../../utils/external-properties'

/** Publishes an unrented external property as a Maskan listing (uses one monthly quota slot). */
export default defineEventHandler(async (event) => {
  const access = await requireHost(event)
  if ('response' in access) return access.response
  const { supabase, user } = access

  const id = getRouterParam(event, 'id')
  if (!id) return notFoundResponse('العقار')

  const admin = getSupabaseServiceClient()
  const [{ data: property }, { data: owner }] = await Promise.all([
    admin
      .from('managed_external_properties')
      .select(EXTERNAL_PROPERTY_COLUMNS)
      .eq('id', id)
      .eq('host_id', user.id)
      .maybeSingle(),
    admin.from('profiles').select('phone').eq('id', user.id).single(),
  ])
  if (!property) return notFoundResponse('العقار')
  if (property.tenant_status === 'confirmed' || property.tenant_status === 'pending') {
    return errorResponse('PROPERTY_RENTED', 'لا يمكن نشر عقار مؤجَّر كإعلان')
  }

  const result = await publishExternalPropertyAsListing(supabase, admin, property, owner?.phone || '')
  if (!result.ok) return errorResponse(result.code, result.message)

  return successResponse({ buildingId: result.buildingId, expiresAt: result.expiresAt }, 'تم نشر العقار كإعلان')
})
