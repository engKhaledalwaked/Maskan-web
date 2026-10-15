import { getSupabaseClient } from '../../utils/supabase'
import { onlyPublicListings } from '../../utils/listings'
import { successResponse, errorResponse, notFoundResponse } from '../../utils/helpers'
import {
  buildingSelect,
  getFallbackPropertyById,
  isDatabaseSchemaMissingError,
  localizeBuildingProperty,
} from '../../utils/properties'
import { getCurrentUser, getMetadataFavoriteIds } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')

  if (!id) {
    return notFoundResponse('العقار')
  }

  const supabase = getSupabaseClient(event)
  const query = getQuery(event)
  const user = await getCurrentUser(supabase)

  const { data, error } = await onlyPublicListings(
    supabase.from('buildings').select(buildingSelect).eq('id', id),
  ).maybeSingle()

  if (error) {
    if (!isDatabaseSchemaMissingError(error)) {
      return errorResponse('FETCH_ERROR', 'فشل في جلب تفاصيل العقار')
    }

    const fallbackProperty = getFallbackPropertyById(id)
    if (!fallbackProperty) {
      return notFoundResponse('العقار')
    }

    if (user) {
      fallbackProperty.saved = getMetadataFavoriteIds(user).includes(fallbackProperty.id)
    }

    return successResponse({ property: fallbackProperty, fallback: true })
  }

  if (!data) {
    return notFoundResponse('العقار')
  }

  const property = localizeBuildingProperty(data, query.locale)

  if (user) {
    const { data: favorite, error: favoriteError } = await supabase
      .from('favorites')
      .select('building_id')
      .eq('user_id', user.id)
      .eq('building_id', property.id)
      .maybeSingle()

    property.saved = isDatabaseSchemaMissingError(favoriteError)
      ? getMetadataFavoriteIds(user).includes(property.id)
      : Boolean(favorite)
  }

  return successResponse({ property })
})
