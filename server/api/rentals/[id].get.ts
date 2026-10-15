import { getSupabaseClient, getSupabaseServiceClient } from '../../utils/supabase'
import { getCurrentUser } from '../../utils/auth'
import { notFoundResponse, successResponse, unauthorizedResponse } from '../../utils/helpers'
import { TENANT_RENTAL_COLUMNS, mapRentalForTenant } from '../../utils/tenant-rentals'

/** Details of a rental the caller was asked to confirm or has confirmed. */
export default defineEventHandler(async (event) => {
  const user = await getCurrentUser(getSupabaseClient(event))
  if (!user) return unauthorizedResponse()

  const id = getRouterParam(event, 'id')
  if (!id) return notFoundResponse('العقار')

  const { data } = await getSupabaseServiceClient()
    .from('managed_external_properties')
    .select(TENANT_RENTAL_COLUMNS)
    .eq('id', id)
    .maybeSingle()

  const isInvited = data?.invited_tenant_id === user.id && data?.tenant_status === 'pending'
  const isTenant = data?.tenant_id === user.id && data?.tenant_status === 'confirmed'
  if (!data || (!isInvited && !isTenant)) return notFoundResponse('العقار')

  return successResponse({ rental: mapRentalForTenant(data) })
})
