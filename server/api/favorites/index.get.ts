import { getSupabaseClient } from '../../utils/supabase'
import { onlyPublicListings } from '../../utils/listings'
import { successResponse, errorResponse } from '../../utils/helpers'
import { getCurrentUser, getMetadataFavoriteIds, requireAuthResponse } from '../../utils/auth'
import {
  buildingSelect,
  getFallbackProperties,
  isDatabaseSchemaMissingError,
  mapBuildingToProperty,
} from '../../utils/properties'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)

  if (!user) {
    return requireAuthResponse()
  }

  const metadataIds = getMetadataFavoriteIds(user)
  const { data: favorites, error: favoritesError } = await supabase
    .from('favorites')
    .select('building_id, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (favoritesError && !isDatabaseSchemaMissingError(favoritesError)) {
    return errorResponse('FETCH_ERROR', 'فشل في جلب العقارات المحفوظة')
  }

  const favoriteIds = favoritesError ? metadataIds : (favorites || []).map((favorite) => favorite.building_id)

  if (!favoriteIds.length) {
    return successResponse({ properties: [] })
  }

  const demoProperties = getFallbackProperties().filter((property) => favoriteIds.includes(property.id))
  demoProperties.forEach((property) => {
    property.saved = true
  })

  const buildingIds = favoriteIds.filter((id) => !id.startsWith('demo-'))
  if (!buildingIds.length) {
    return successResponse({ properties: orderByIds(demoProperties, favoriteIds), fallback: Boolean(favoritesError) })
  }

  const { data: buildings, error: buildingsError } = await onlyPublicListings(
    supabase.from('buildings').select(buildingSelect).in('id', buildingIds),
  )

  if (buildingsError && !isDatabaseSchemaMissingError(buildingsError)) {
    return errorResponse('FETCH_ERROR', 'فشل في جلب بيانات العقارات المحفوظة')
  }

  const realProperties = (buildings || []).map((building) => ({
    ...mapBuildingToProperty(building),
    saved: true,
  }))

  return successResponse({
    properties: orderByIds([...realProperties, ...demoProperties], favoriteIds),
    fallback: Boolean(favoritesError || buildingsError),
  })
})

function orderByIds(properties: any[], ids: string[]) {
  const byId = new Map(properties.map((property) => [property.id, property]))
  return ids.map((id) => byId.get(id)).filter(Boolean)
}
