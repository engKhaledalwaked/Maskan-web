import type { ApiResponse, Property, PropertyFilters } from '~/types'

export type PropertySort = 'recommended' | 'price_low' | 'price_high' | 'rating' | 'newest'

export interface PropertySearchFilters extends PropertyFilters {
  search?: string
  sort?: PropertySort
  bedrooms?: number
  amenities?: string[]
}

export function useProperties() {
  const router = useRouter()
  const route = useRoute()
  const localePath = useLocalePath()
  const { locale, t } = useI18n()
  const { isAuthenticated, loadStoredSession, getAuthHeaders, ensureValidToken } = useAuth()

  const properties = ref<Property[]>([])
  const isLoading = ref(false)
  const isLoadingMore = ref(false)
  const error = ref<string | null>(null)
  const usingFallback = ref(false)
  const hasLoaded = ref(false)
  const lastFilters = ref<PropertySearchFilters | undefined>()
  let latestRequest = 0
  const pagination = ref({
    page: 1,
    perPage: 12,
    total: 0,
    totalPages: 0,
  })

  async function fetchProperties(filters?: PropertySearchFilters, options: { append?: boolean } = {}) {
    const requestId = ++latestRequest
    if (filters !== undefined) {
      lastFilters.value = {
        ...filters,
        amenities: filters.amenities ? [...filters.amenities] : undefined,
      }
    }

    if (options.append) {
      isLoadingMore.value = true
    } else {
      isLoading.value = true
    }
    error.value = null

    try {
      await ensureValidToken()
      const response = await $fetch<
        ApiResponse<{
          properties: Property[]
          total: number
          page: number
          perPage: number
          totalPages: number
          fallback?: boolean
        }>
      >('/api/properties', {
        headers: await getAuthHeaders(),
        query: {
          category: filters?.category,
          city: filters?.city,
          rentalType: filters?.rentalType,
          minPrice: filters?.minPrice,
          maxPrice: filters?.maxPrice,
          bedrooms: filters?.bedrooms,
          amenities: filters?.amenities?.join(','),
          search: filters?.search,
          sort: filters?.sort,
          locale: locale.value,
          page: pagination.value.page,
          perPage: pagination.value.perPage,
        },
      })

      if (requestId !== latestRequest) return

      if (!response.success || !response.data) {
        error.value = response.error?.message || t('explore.load_failed')
        return
      }

      properties.value = options.append ? [...properties.value, ...response.data.properties] : response.data.properties
      pagination.value.total = response.data.total
      pagination.value.page = response.data.page
      pagination.value.perPage = response.data.perPage
      pagination.value.totalPages = response.data.totalPages
      usingFallback.value = Boolean(response.data.fallback)
    } catch {
      if (requestId !== latestRequest) return
      error.value = t('explore.load_failed')
    } finally {
      if (requestId === latestRequest) {
        isLoading.value = false
        isLoadingMore.value = false
        hasLoaded.value = true
      }
    }
  }

  async function fetchPropertyById(id: string): Promise<Property | null> {
    isLoading.value = true
    error.value = null

    try {
      await ensureValidToken()
      const response = await $fetch<ApiResponse<{ property: Property; fallback?: boolean }>>(`/api/properties/${id}`, {
        headers: await getAuthHeaders(),
        query: { locale: locale.value },
      })

      if (!response.success || !response.data?.property) {
        error.value = response.error?.message || t('explore.detail_load_failed')
        return null
      }

      usingFallback.value = Boolean(response.data.fallback)
      return response.data.property
    } catch (e) {
      error.value = t('explore.detail_load_failed')
      return null
    } finally {
      isLoading.value = false
    }
  }

  async function toggleFavorite(propertyId: string, currentSaved?: boolean): Promise<boolean | null> {
    const property = properties.value.find((item) => item.id === propertyId)
    const previousState = currentSaved ?? property?.saved ?? false

    if (!isAuthenticated.value) {
      await loadStoredSession()
    }

    if (!isAuthenticated.value) {
      await router.push({
        path: localePath('/auth/login'),
        query: { redirect: route.fullPath },
      })
      return null
    }

    if (property) {
      property.saved = !previousState
    }

    try {
      await ensureValidToken()
      const response = await $fetch<ApiResponse<{ saved: boolean }>>(`/api/favorites/${propertyId}`, {
        method: previousState ? 'DELETE' : 'POST',
        headers: await getAuthHeaders(),
      })

      if (!response.success) {
        if (property) property.saved = previousState
        error.value = response.error?.message || t('explore.favorite_failed')
        return null
      }

      const saved = Boolean(response.data?.saved)
      if (property) {
        property.saved = saved
      }

      return saved
    } catch (e) {
      if (property) property.saved = previousState
      error.value = t('explore.favorite_failed')
      return null
    }
  }

  async function fetchFavorites() {
    isLoading.value = true
    error.value = null

    if (!isAuthenticated.value) {
      await loadStoredSession()
    }

    if (!isAuthenticated.value) {
      await router.push({
        path: localePath('/auth/login'),
        query: { redirect: route.fullPath },
      })
      isLoading.value = false
      return
    }

    try {
      await ensureValidToken()
      const response = await $fetch<ApiResponse<{ properties: Property[] }>>('/api/favorites', {
        headers: await getAuthHeaders(),
      })

      if (!response.success || !response.data) {
        error.value = response.error?.message || t('explore.favorites_load_failed')
        return
      }

      properties.value = response.data.properties
      hasLoaded.value = true
    } catch (e) {
      error.value = t('explore.favorites_load_failed')
    } finally {
      isLoading.value = false
      hasLoaded.value = true
    }
  }

  function setPage(page: number) {
    pagination.value.page = page
    fetchProperties(lastFilters.value)
  }

  async function loadMore() {
    if (isLoadingMore.value || pagination.value.page >= pagination.value.totalPages) return
    pagination.value.page += 1
    await fetchProperties(lastFilters.value, { append: true })
  }

  return {
    properties,
    isLoading,
    isLoadingMore,
    error,
    usingFallback,
    hasLoaded,
    pagination,
    fetchProperties,
    fetchPropertyById,
    fetchFavorites,
    toggleFavorite,
    setPage,
    loadMore,
  }
}
