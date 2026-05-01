import { getSupabaseClient } from '../../utils/supabase'
import { successResponse, errorResponse, notFoundResponse } from '../../utils/helpers'
import {
  getCurrentUser,
  getMetadataFavoriteIds,
  requireAuthResponse,
  setMetadataFavoriteIds,
} from '../../utils/auth'
import { isDatabaseSchemaMissingError } from '../../utils/properties'

export default defineEventHandler(async (event) => {
  const buildingId = getRouterParam(event, 'id')
  if (!buildingId) {
    return notFoundResponse('العقار')
  }

  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)

  if (!user) {
    return requireAuthResponse()
  }

  if (buildingId.startsWith('demo-')) {
    const currentIds = getMetadataFavoriteIds(user)
    const { error } = await setMetadataFavoriteIds(supabase, user, [...currentIds, buildingId])
    return error
      ? errorResponse('SAVE_ERROR', 'تعذر حفظ العقار في المفضلة')
      : successResponse({ saved: true })
  }

  const { error } = await supabase
    .from('favorites')
    .upsert(
      { user_id: user.id, building_id: buildingId },
      { onConflict: 'user_id,building_id', ignoreDuplicates: true }
    )

  if (error) {
    if (!isDatabaseSchemaMissingError(error)) {
      return errorResponse('SAVE_ERROR', 'تعذر حفظ العقار في المفضلة')
    }

    const currentIds = getMetadataFavoriteIds(user)
    const { error: metadataError } = await setMetadataFavoriteIds(supabase, user, [...currentIds, buildingId])
    if (metadataError) {
      return errorResponse('SAVE_ERROR', 'تعذر حفظ العقار في المفضلة')
    }
  }

  return successResponse({ saved: true })
})
