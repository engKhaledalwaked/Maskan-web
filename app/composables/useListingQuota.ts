import type { ListingQuota } from '~~/shared/listingQuota'

export type { ListingQuota }

/** The owner's monthly listing publish quota. */
export function useListingQuota() {
  const { getAuthHeaders } = useAuth()
  const quota = ref<ListingQuota | null>(null)

  async function loadQuota() {
    try {
      const response = await $fetch<{ success: boolean; data?: { quota: ListingQuota } }>('/api/owner/listing-quota', {
        headers: await getAuthHeaders(),
      })
      quota.value = response.success ? response.data!.quota : null
    } catch {
      quota.value = null
    }
    return quota.value
  }

  const quotaExhausted = computed(() => quota.value?.remaining === 0)

  return { quota, quotaExhausted, loadQuota }
}
