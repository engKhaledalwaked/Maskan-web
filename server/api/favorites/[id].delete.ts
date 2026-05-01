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
    const { error } = await setMetadataFavoriteIds(
      supabase,
      user,
      currentIds.filter((id) => id !== buildingId)
    )

    return error
      ? errorResponse('REMOVE_ERROR', 'تعذر إزالة العقار من المفضلة')
      : successResponse({ saved: false })
  }

  const { error } = await supabase
    .from('favorites')
    .delete()
    .eq('user_id', user.id)
    .eq('building_id', buildingId)

  if (error) {
    if (!isDatabaseSchemaMissingError(error)) {
      return errorResponse('REMOVE_ERROR', 'تعذر إزالة العقار من المفضلة')
    }

    const currentIds = getMetadataFavoriteIds(user)
    const { error: metadataError } = await setMetadataFavoriteIds(
      supabase,
      user,
      currentIds.filter((id) => id !== buildingId)
    )

    if (metadataError) {
      return errorResponse('REMOVE_ERROR', 'تعذر إزالة العقار من المفضلة')
    }
  }

  return successResponse({ saved: false })
})
