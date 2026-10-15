import { getSupabaseClient } from '../../utils/supabase'
import { onlyPublicListings } from '../../utils/listings'
import { successResponse, errorResponse } from '../../utils/helpers'
import {
  applyPropertyQueryFilters,
  buildingSelect,
  getFallbackProperties,
  isDatabaseSchemaMissingError,
  localizeBuildingProperty,
  sortPropertiesByBoostPriority,
} from '../../utils/properties'
import { getCurrentUser, getMetadataFavoriteIds } from '../../utils/auth'

const SUPPORTED_SORTS = new Set(['recommended', 'price_low', 'price_high', 'rating', 'newest'])

function normalizeSearchText(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLocaleLowerCase()
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
}

function applyExplorerFilters(properties: any[], query: Record<string, any>) {
  const search = normalizeSearchText(query.search || query.q)
  const requestedBedrooms = Number(query.bedrooms)
  const amenities = String(query.amenities || '')
    .split(',')
    .map((amenity) => amenity.trim().toLowerCase())
    .filter(Boolean)

  return properties.filter((property) => {
    if (search) {
      const searchable = normalizeSearchText(
        [
          property.name,
          property.description,
          property.location?.city,
          property.location?.district,
          property.location?.address,
        ]
          .filter(Boolean)
          .join(' '),
      )
      if (!searchable.includes(search)) return false
    }

    if (Number.isSafeInteger(requestedBedrooms) && requestedBedrooms > 0) {
      if (Number(property.bedrooms || 0) < requestedBedrooms) return false
    }

    if (amenities.length) {
      const propertyAmenities = new Set(
        (Array.isArray(property.amenities) ? property.amenities : []).map((amenity: unknown) =>
          String(amenity).toLowerCase(),
        ),
      )
      if (!amenities.every((amenity) => propertyAmenities.has(amenity))) return false
    }

    return true
  })
}

function sortExplorerResults(properties: any[], requestedSort: unknown) {
  const sort = SUPPORTED_SORTS.has(String(requestedSort)) ? String(requestedSort) : 'recommended'
  if (sort === 'recommended') return sortPropertiesByBoostPriority(properties)

  return [...properties].sort((left, right) => {
    if (sort === 'price_low') {
      return Number(left.price || 0) - Number(right.price || 0)
    }
    if (sort === 'price_high') {
      return Number(right.price || 0) - Number(left.price || 0)
    }
    if (sort === 'rating') {
      return (
        Number(right.rating || 0) - Number(left.rating || 0) ||
        Number(right.reviewCount || 0) - Number(left.reviewCount || 0)
      )
    }

    const newest = Date.parse(String(right.createdAt || '')) - Date.parse(String(left.createdAt || ''))
    return Number.isFinite(newest) && newest ? newest : String(left.id || '').localeCompare(String(right.id || ''))
  })
}

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const supabase = getSupabaseClient(event)
  const requestedPage = Number(query.page)
  const requestedPerPage = Number(query.perPage)
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1
  const perPage = Number.isSafeInteger(requestedPerPage) && requestedPerPage > 0 ? Math.min(requestedPerPage, 48) : 12
  const from = (page - 1) * perPage
  const to = from + perPage - 1
  const user = await getCurrentUser(supabase)
  const metadataSavedIds = new Set(user ? getMetadataFavoriteIds(user) : [])

  // Fetch the complete filtered candidate set before pagination. Boost state is
  // time-dependent, so applying a database range first can place an active Pro
  // listing on a later page behind Basic or organic listings. City is also
  // applied after mapping so Arabic and English forms share one matcher.
  const data: any[] = []
  const batchSize = 1000
  let candidateOffset = 0
  let error: any = null
  while (true) {
    let queryBuilder = onlyPublicListings(supabase.from('buildings').select(buildingSelect))

    if (query.category) {
      queryBuilder = queryBuilder.eq('category', query.category)
    }
    const result = await queryBuilder
      .order('created_at', { ascending: false })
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
      return errorResponse('FETCH_ERROR', 'فشل في جلب العقارات')
    }

    const allFallbackProperties = sortExplorerResults(
      applyExplorerFilters(
        applyPropertyQueryFilters(getFallbackProperties(query.category ? String(query.category) : undefined), query),
        query,
      ),
      query.sort,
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

  const allProperties = sortExplorerResults(
    applyExplorerFilters(
      applyPropertyQueryFilters(
        data.map((building) => localizeBuildingProperty(building, query.locale)),
        query,
      ),
      query,
    ),
    query.sort,
  )
  const properties = allProperties.slice(from, to + 1)

  if (user && properties.length) {
    const { data: favorites, error: favoritesError } = await supabase
      .from('favorites')
      .select('building_id')
      .eq('user_id', user.id)
      .in(
        'building_id',
        properties.map((property) => property.id),
      )

    const savedIds = isDatabaseSchemaMissingError(favoritesError)
      ? metadataSavedIds
      : new Set((favorites || []).map((favorite) => favorite.building_id))

    properties.forEach((property) => {
      property.saved = savedIds.has(property.id)
    })
  }

  return successResponse({
    properties,
    total: allProperties.length,
    page,
    perPage,
    totalPages: Math.ceil(allProperties.length / perPage),
  })
})
