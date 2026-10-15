import { requireHost } from '../../utils/auth'
import { successResponse, errorResponse, validationErrorResponse } from '../../utils/helpers'
import { createListingRecords, parseListingInput, publishListing, quotaExhaustedError } from '../../utils/listings'

export default defineEventHandler(async (event) => {
  const access = await requireHost(event)
  if ('response' in access) return access.response
  const { supabase, user } = access

  const { input, errors } = parseListingInput(await readBody(event))
  if (!input) {
    return validationErrorResponse(errors)
  }

  // Fail before creating anything when the month's quota is used up.
  const quotaError = await quotaExhaustedError(supabase)
  if (quotaError) return errorResponse(quotaError.code, quotaError.message)

  const created = await createListingRecords(supabase, user.id, input)
  if ('code' in created) {
    return errorResponse(created.code, created.message)
  }

  const published = await publishListing(supabase, created.id)
  if (!published.ok) {
    // The listing exists but stays unpublished; the owner can publish it from "My listings".
    return successResponse(
      { id: created.id, published: false, publishError: published.code },
      'تمت إضافة العقار، لكن لم يتم نشره',
    )
  }

  return successResponse(
    { id: created.id, published: true, expiresAt: published.expiresAt, quota: published.quota },
    'تمت إضافة العقار ونشره بنجاح',
  )
})
