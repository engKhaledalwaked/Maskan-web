import { getSupabaseClient } from '../../utils/supabase'
import { successResponse, errorResponse } from '../../utils/helpers'
import {
  applyPropertyQueryFilters,
  buildingSelect,
  getFallbackProperties,
  isDatabaseSchemaMissingError,
  mapBuildingToProperty,
} from '../../utils/properties'
import { getCurrentUser, getMetadataFavoriteIds } from '../../utils/auth'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const supabase = getSupabaseClient(event)
  const page = Number(query.page) || 1
  const perPage = Number(query.perPage) || 12
  const from = (page - 1) * perPage
  const to = from + perPage - 1
  const user = await getCurrentUser(supabase)
  const metadataSavedIds = new Set(user ? getMetadataFavoriteIds(user) : [])

  let queryBuilder = supabase
    .from('buildings')
    .select(buildingSelect, { count: 'exact' })
    .eq('is_active', true)

  if (query.category) {
    queryBuilder = queryBuilder.eq('category', query.category)
  }

  if (query.city) {
    queryBuilder = queryBuilder.ilike('city', `%${query.city}%`)
  }

  queryBuilder = queryBuilder
    .order('boost_expires_at', { ascending: false, nullsFirst: false })
    .order('avg_rating', { ascending: false })
    .order('created_at', { ascending: false })
    .range(from, to)

  const { data, error, count } = await queryBuilder

  if (error) {
    if (!isDatabaseSchemaMissingError(error)) {
      return errorResponse('FETCH_ERROR', 'فشل في جلب العقارات')
    }

    const allFallbackProperties = applyPropertyQueryFilters(
      getFallbackProperties(query.category ? String(query.category) : undefined),
      query
    )
    const properties = allFallbackProperties.slice(from, to + 1)
    properties.forEach((property) => {
      property.saved = metadataSavedIds.has(property.id)
    })

    return successResponse({
      properties,
      total: allFallbackProperties.length,
      page,
      perPage,
      totalPages: Math.ceil(allFallbackProperties.length / perPage),
      fallback: true,
    })
  }

  const properties = applyPropertyQueryFilters(
    (data || []).map(mapBuildingToProperty),
    query
  )

  if (user && properties.length) {
    const { data: favorites, error: favoritesError } = await supabase
      .from('favorites')
      .select('building_id')
      .eq('user_id', user.id)
      .in('building_id', properties.map((property) => property.id))

    const savedIds = isDatabaseSchemaMissingError(favoritesError)
      ? metadataSavedIds
      : new Set((favorites || []).map((favorite) => favorite.building_id))

    properties.forEach((property) => {
      property.saved = savedIds.has(property.id)
    })
  }

  return successResponse({
    properties,
    total: count || properties.length,
    page,
    perPage,
    totalPages: Math.ceil((count || properties.length) / perPage),
  })
})
