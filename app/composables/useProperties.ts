import type { ApiResponse, Property, PropertyFilters } from '~/types'

export function useProperties() {
  const router = useRouter()
  const route = useRoute()
  const localePath = useLocalePath()
  const { isAuthenticated, loadStoredSession, getAuthHeaders, ensureValidToken } = useAuth()

  const properties = ref<Property[]>([])
  const isLoading = ref(false)
  const isLoadingMore = ref(false)
  const error = ref<string | null>(null)
  const usingFallback = ref(false)
  const hasLoaded = ref(false)
  const lastFilters = ref<PropertyFilters | undefined>()
  const pagination = ref({
    page: 1,
    perPage: 12,
    total: 0,
    totalPages: 0,
  })

  async function fetchProperties(filters?: PropertyFilters, options: { append?: boolean } = {}) {
    if (filters !== undefined) {
      lastFilters.value = filters
    }

    if (options.append) {
      isLoadingMore.value = true
    } else {
      isLoading.value = true
    }
    error.value = null

    try {
      await ensureValidToken()
      const response = await $fetch<ApiResponse<{
        properties: Property[]
        total: number
        page: number
        perPage: number
        totalPages: number
        fallback?: boolean
      }>>('/api/properties', {
        headers: await getAuthHeaders(),
        query: {
          category: filters?.category,
          city: filters?.city,
          rentalType: filters?.rentalType,
          minPrice: filters?.minPrice,
          maxPrice: filters?.maxPrice,
          page: pagination.value.page,
          perPage: pagination.value.perPage,
        },
      })

      if (!response.success || !response.data) {
        error.value = response.error?.message || 'فشل في جلب العقارات'
        return
      }

      properties.value = options.append
        ? [...properties.value, ...response.data.properties]
        : response.data.properties
      pagination.value.total = response.data.total
      pagination.value.page = response.data.page
      pagination.value.perPage = response.data.perPage
      pagination.value.totalPages = response.data.totalPages
      usingFallback.value = Boolean(response.data.fallback)
    } catch (e) {
      error.value = 'حدث خطأ في جلب العقارات'
    } finally {
      isLoading.value = false
      isLoadingMore.value = false
      hasLoaded.value = true
    }
  }

  async function fetchPropertyById(id: string): Promise<Property | null> {
    isLoading.value = true
    error.value = null

    try {
      await ensureValidToken()
      const response = await $fetch<ApiResponse<{ property: Property, fallback?: boolean }>>(`/api/properties/${id}`, {
        headers: await getAuthHeaders(),
      })

      if (!response.success || !response.data?.property) {
        error.value = response.error?.message || 'فشل في جلب تفاصيل العقار'
        return null
      }

      usingFallback.value = Boolean(response.data.fallback)
      return response.data.property
    } catch (e) {
      error.value = 'حدث خطأ في جلب تفاصيل العقار'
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
        error.value = response.error?.message || 'تعذر تحديث المفضلة'
        return null
      }

      const saved = Boolean(response.data?.saved)
      if (property) {
        property.saved = saved
      }

      return saved
    } catch (e) {
      if (property) property.saved = previousState
      error.value = 'تعذر تحديث المفضلة'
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
        error.value = response.error?.message || 'فشل في جلب المفضلة'
        return
      }

      properties.value = response.data.properties
      hasLoaded.value = true
    } catch (e) {
      error.value = 'فشل في جلب المفضلة'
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
