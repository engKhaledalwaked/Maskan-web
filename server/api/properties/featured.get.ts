import { getSupabaseClient } from '../../utils/supabase'
import { onlyPublicListings } from '../../utils/listings'
import { errorResponse, successResponse } from '../../utils/helpers'
import {
  applyPropertyQueryFilters,
  buildingSelect,
  getFallbackProperties,
  isDatabaseSchemaMissingError,
  localizeBuildingProperty,
  selectFeaturedProperties,
} from '../../utils/properties'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const requestedLimit = Number(query.limit)
  const limit = Number.isSafeInteger(requestedLimit) && requestedLimit > 0 ? Math.min(requestedLimit, 12) : 6
  const rotationKey = new Date().toISOString().slice(0, 10)
  const supabase = getSupabaseClient(event)

  // The home recommendations intentionally use only the highest placement
  // level. Lower placement levels remain useful in search ordering, but never
  // fill this section when no top-level candidate exists.
  const data: any[] = []
  const batchSize = 1000
  let candidateOffset = 0
  let error: any = null
  while (true) {
    let queryBuilder = onlyPublicListings(supabase.from('buildings').select(buildingSelect))

    if (query.category) {
      queryBuilder = queryBuilder.eq('category', String(query.category))
    }
    const result = await queryBuilder
      .order('id', { ascending: true })
      .range(candidateOffset, candidateOffset + batchSize - 1)
    if (result.error) {
      error = result.error
      break
    }

    const batch = result.data || []
    data.push(...batch)
    if (batch.length < batchSize) break
    candidateOffset += batchSize
  }
  if (error) {
    if (!isDatabaseSchemaMissingError(error)) {
      return errorResponse('FEATURED_FETCH_FAILED', 'فشل في جلب العقارات المميزة')
    }

    const fallbackSelection = selectFeaturedProperties(
      applyPropertyQueryFilters(getFallbackProperties(query.category ? String(query.category) : undefined), query),
      limit,
      rotationKey,
    )
    return successResponse({
      ...fallbackSelection,
      rotationKey,
      fallback: true,
    })
  }

  const selection = selectFeaturedProperties(
    applyPropertyQueryFilters(
      data.map((building) => localizeBuildingProperty(building, query.locale)),
      query,
    ),
    limit,
    rotationKey,
  )

  return successResponse({
    ...selection,
    rotationKey,
  })
})
