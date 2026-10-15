import { requireHost } from '../../../../utils/auth'
import { errorResponse, notFoundResponse, successResponse } from '../../../../utils/helpers'
import { publishListing } from '../../../../utils/listings'

/** Republishes an expired listing for another 30 days (uses one monthly quota slot). */
export default defineEventHandler(async (event) => {
  const access = await requireHost(event)
  if ('response' in access) return access.response

  const id = getRouterParam(event, 'id')
  if (!id) return notFoundResponse('الإعلان')

  const result = await publishListing(access.supabase, id)
  if (!result.ok) return errorResponse(result.code, result.message)

  return successResponse(
    { publishedAt: result.publishedAt, expiresAt: result.expiresAt, quota: result.quota },
    'تمت إعادة نشر الإعلان لمدة 30 يوماً',
  )
})
