import { requireHost } from '../../../utils/auth'
import { getSupabaseServiceClient } from '../../../utils/supabase'
import { errorResponse, successResponse } from '../../../utils/helpers'
import { EXTERNAL_PROPERTY_COLUMNS, mapExternalPropertyForOwner } from '../../../utils/external-properties'

/** The owner's off-Maskan properties under management. */
export default defineEventHandler(async (event) => {
  const access = await requireHost(event)
  if ('response' in access) return access.response

  // Service client: the row includes tenant account ids, which owners cannot select.
  const { data, error } = await getSupabaseServiceClient()
    .from('managed_external_properties')
    .select(EXTERNAL_PROPERTY_COLUMNS)
    .eq('host_id', access.user.id)
    .order('created_at', { ascending: false })
  if (error) return errorResponse('EXTERNAL_PROPERTIES_FETCH_FAILED', 'تعذر جلب العقارات المضافة')

  return successResponse({ properties: (data || []).map((row) => mapExternalPropertyForOwner(row)) })
})
