import { getSupabaseClient, getSupabaseServiceClient } from '../../utils/supabase'
import { getCurrentUser } from '../../utils/auth'
import { errorResponse, successResponse, unauthorizedResponse } from '../../utils/helpers'
import { TENANT_RENTAL_COLUMNS, mapRentalForTenant } from '../../utils/tenant-rentals'

/** The tenant's confirmed rentals and rental confirmation requests waiting for them. */
export default defineEventHandler(async (event) => {
  const user = await getCurrentUser(getSupabaseClient(event))
  if (!user) return unauthorizedResponse()

  const { data, error } = await getSupabaseServiceClient()
    .from('managed_external_properties')
    .select(TENANT_RENTAL_COLUMNS)
    .or(
      `and(tenant_id.eq.${user.id},tenant_status.eq.confirmed),and(invited_tenant_id.eq.${user.id},tenant_status.eq.pending)`,
    )
    .order('created_at', { ascending: false })
  if (error) return errorResponse('RENTALS_FETCH_FAILED', 'تعذر جلب العقارات المستأجرة')

  const rentals = (data || []).map(mapRentalForTenant)
  return successResponse({
    rentals: rentals.filter((rental) => rental.status === 'confirmed'),
    requests: rentals.filter((rental) => rental.status === 'pending'),
  })
})
