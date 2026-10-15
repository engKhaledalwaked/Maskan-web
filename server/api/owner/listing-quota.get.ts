import { requireHost } from '../../utils/auth'
import { errorResponse, successResponse } from '../../utils/helpers'
import { getListingQuota } from '../../utils/listings'

/** Monthly listing publish quota for the current owner. */
export default defineEventHandler(async (event) => {
  const access = await requireHost(event)
  if ('response' in access) return access.response

  const quota = await getListingQuota(access.supabase)
  if (!quota) return errorResponse('QUOTA_FETCH_FAILED', 'تعذر جلب الحد الشهري للإعلانات')
  return successResponse({ quota })
})
