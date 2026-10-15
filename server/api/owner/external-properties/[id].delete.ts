import { requireHost } from '../../../utils/auth'
import { getSupabaseServiceClient } from '../../../utils/supabase'
import { errorResponse, notFoundResponse, successResponse } from '../../../utils/helpers'

/** Removes an external property from the owner's plan (frees one plan slot). A listing created from it is kept. */
export default defineEventHandler(async (event) => {
  const access = await requireHost(event)
  if ('response' in access) return access.response

  const id = getRouterParam(event, 'id')
  if (!id) return notFoundResponse('العقار')

  const { data, error } = await getSupabaseServiceClient()
    .from('managed_external_properties')
    .delete()
    .eq('id', id)
    .eq('host_id', access.user.id)
    .select('id')
  if (error) return errorResponse('DELETE_FAILED', 'تعذر حذف العقار')
  if (!data?.length) return notFoundResponse('العقار')

  return successResponse({ id }, 'تمت إزالة العقار من خطتك')
})
