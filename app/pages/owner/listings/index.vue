<template>
  <div class="owner-page">
    <div class="container">
      <div class="section-heading">
        <div>
          <p class="owner-kicker">{{ $t('owner.listings.kicker') }}</p>
          <h1>{{ $t('owner.listings.title') }}</h1>
          <p class="section-subtitle">{{ $t('owner.listings.subtitle') }}</p>
        </div>
        <button v-if="quotaExhausted" type="button" class="btn btn-primary" disabled>
          <MaskanIcon name="addHome" mode="light" size="20px" />
          {{ $t('owner.layout.add_property') }}
        </button>
        <NuxtLink v-else :to="localePath('/owner/properties/new')" class="btn btn-primary">
          <MaskanIcon name="addHome" mode="light" size="20px" />
          {{ $t('owner.layout.add_property') }}
        </NuxtLink>
      </div>

      <ListingQuotaCard :quota="quota" />

      <p v-if="actionMessage" class="action-message" :class="{ 'is-error': actionIsError }" role="status">
        {{ actionMessage }}
      </p>

      <div v-if="isLoading" class="manage-list">
        <div v-for="i in 3" :key="i" class="skeleton-block"></div>
      </div>

      <div v-else-if="loadFailed" class="empty-owner" role="alert">
        <p>{{ $t('owner.home.properties_load_error') }}</p>
        <button type="button" class="btn btn-secondary" @click="load">{{ $t('common.retry') }}</button>
      </div>

      <div v-else-if="listings.length" class="manage-list">
        <OwnerPropertyCard
          v-for="listing in listings"
          :key="listing.id"
          :image="listing.image"
          :title="listing.name"
          :subtitle="[listing.city, listing.address].filter(Boolean).join(' - ')"
          :metrics="[
            { label: $t('owner.manage.unit'), value: listing.unitsCount },
            { label: $t('owner.home.available_short'), value: listing.availableUnits },
            { label: $t('owner.home.occupied_short'), value: listing.occupiedUnits },
          ]"
        >
          <template #pills>
            <StatusPill :tone="statusTone(listing.listing.status)">
              {{ statusLabel(listing.listing) }}
            </StatusPill>
            <StatusPill v-if="listing.featured" :tone="listing.boostLevel === 'pro' ? 'boost-pro' : 'boost'">
              {{ $t(`owner.manage.boosted_${listing.boostLevel === 'pro' ? 'pro' : 'basic'}`) }}
            </StatusPill>
          </template>
          <template #actions>
            <NuxtLink :to="localePath(`/owner/listings/${listing.id}/edit`)" class="btn btn-secondary btn-sm">
              {{ $t('owner.listings.edit') }}
            </NuxtLink>
            <button
              v-if="listing.listing.status === 'expired'"
              type="button"
              class="btn btn-primary btn-sm"
              @click="openRepublish(listing)"
            >
              {{ $t('owner.listings.republish') }}
            </button>
            <button
              v-if="listing.listing.status === 'published'"
              type="button"
              class="btn btn-ghost btn-sm"
              @click="openBoost(listing)"
            >
              {{ $t('boost.title') }}
            </button>
            <NuxtLink :to="localePath(`/owner/${listing.id}`)" class="btn btn-ghost btn-sm">
              {{ $t('owner.listings.property_details') }}
            </NuxtLink>
          </template>
        </OwnerPropertyCard>
      </div>

      <div v-else class="empty-owner">
        <MaskanIcon name="building" size="56px" />
        <h3>{{ $t('owner.listings.empty_title') }}</h3>
        <p>{{ $t('owner.listings.empty_desc') }}</p>
        <NuxtLink v-if="!quotaExhausted" :to="localePath('/owner/properties/new')" class="btn btn-primary">
          {{ $t('owner.layout.add_property') }}
        </NuxtLink>
      </div>
    </div>

    <BoostModal v-model="boostOpen" :building="boostBuilding" />

    <Teleport to="body">
      <div v-if="republishTarget" class="modal-overlay" @click.self="closeRepublish" @keydown.esc="closeRepublish">
        <section
          class="modal-content republish-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="republish-title"
        >
          <button type="button" autofocus class="modal-close" :aria-label="$t('common.close')" @click="closeRepublish">
            ✕
          </button>
          <h2 id="republish-title">{{ $t('owner.listings.republish_title') }}</h2>
          <p>{{ $t('owner.listings.republish_desc', { name: republishTarget.name }) }}</p>
          <p v-if="quota && quota.limit !== -1" class="republish-quota">
            {{ $t('owner.listings.republish_quota', { remaining: quota.remaining, limit: quota.limit }) }}
          </p>
          <p v-if="quotaExhausted" class="republish-error">{{ $t('owner.listings.quota_exhausted') }}</p>
          <p v-if="republishError" class="republish-error" role="alert">{{ republishError }}</p>
          <div class="dialog-actions">
            <button type="button" class="btn btn-ghost" :disabled="republishing" @click="closeRepublish">
              {{ $t('common.cancel') }}
            </button>
            <button
              type="button"
              class="btn btn-primary"
              :disabled="republishing || quotaExhausted"
              @click="confirmRepublish"
            >
              {{ republishing ? $t('common.loading') : $t('owner.listings.republish_confirm') }}
            </button>
          </div>
        </section>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'owner', middleware: 'owner' })

type ListingState = {
  status: 'published' | 'expired' | 'suspended'
  publishedAt: string | null
  expiresAt: string | null
}

const localePath = useLocalePath()
const { t } = useI18n()
const { getAuthHeaders } = useAuth()
const { formatDate } = useUtils()

useHead({ title: () => `${t('owner.listings.title')} — ${t('app.name')}` })

const listings = ref<any[]>([])
const { quota, quotaExhausted } = useListingQuota()
const isLoading = ref(true)
const loadFailed = ref(false)
const boostOpen = ref(false)
const boostBuilding = ref<any>(null)
const republishTarget = ref<any>(null)
const republishing = ref(false)
const republishError = ref('')
const actionMessage = ref('')
const actionIsError = ref(false)

onMounted(load)

async function load() {
  isLoading.value = true
  loadFailed.value = false
  try {
    const response = await $fetch<any>('/api/owner/properties', { headers: await getAuthHeaders() })
    loadFailed.value = !response.success
    listings.value = response.success ? response.data.properties : []
    // The listing quota comes with the listings, so no separate request is needed.
    quota.value = response.success ? response.data.listingQuota : null
  } catch {
    loadFailed.value = true
  } finally {
    isLoading.value = false
  }
}

function statusTone(status: ListingState['status']) {
  if (status === 'published') return 'success'
  if (status === 'expired') return 'warning'
  return 'danger'
}

function statusLabel(listing: ListingState) {
  if (listing.status === 'published') {
    return listing.expiresAt
      ? t('owner.listings.status_published_until', { date: formatDate(listing.expiresAt) })
      : t('owner.listings.status_published')
  }
  return t(`owner.listings.status_${listing.status}`)
}

function openBoost(listing: any) {
  boostBuilding.value = {
    id: listing.id,
    name_ar: listing.name,
    unitCount: Number(listing.unitsCount || 0),
    currentBoostLevel: listing.boostLevel || null,
    currentBoostExpiresAt: listing.boostExpiresAt || null,
  }
  boostOpen.value = true
}

function openRepublish(listing: any) {
  republishTarget.value = listing
  republishError.value = ''
}

function closeRepublish() {
  if (!republishing.value) republishTarget.value = null
}

async function confirmRepublish() {
  if (!republishTarget.value) return
  republishing.value = true
  republishError.value = ''
  try {
    const response = await $fetch<any>(`/api/owner/properties/${republishTarget.value.id}/republish`, {
      method: 'POST',
      headers: await getAuthHeaders(),
    })
    if (!response.success) {
      republishError.value = response.error?.message || t('owner.listings.republish_failed')
      return
    }
    actionMessage.value = t('owner.listings.republished', { date: formatDate(response.data.expiresAt) })
    actionIsError.value = false
    republishTarget.value = null
    await load()
  } catch (error: any) {
    republishError.value = error?.data?.error?.message || t('owner.listings.republish_failed')
  } finally {
    republishing.value = false
  }
}
</script>

<style scoped>
.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-md);
  margin-bottom: var(--space-lg);
}
.section-heading h1 {
  font-size: var(--fs-2xl);
}
.section-subtitle {
  margin-top: 4px;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}
.owner-kicker {
  color: var(--color-cta);
  font-size: var(--fs-sm);
  font-weight: 800;
}
.btn-sm {
  padding: 0.4rem 0.8rem;
  font-size: var(--fs-xs);
}
.manage-list {
  display: grid;
  gap: var(--space-md);
}
.skeleton-block {
  min-height: 160px;
  border-radius: var(--radius-md);
}
.empty-owner {
  min-height: 260px;
  display: grid;
  place-items: center;
  gap: var(--space-sm);
  padding: var(--space-xl);
  text-align: center;
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
}
.empty-owner p {
  color: var(--color-text-secondary);
}
.action-message {
  margin-bottom: var(--space-md);
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-md);
  color: var(--color-success);
  background: rgba(16, 185, 129, 0.12);
  font-weight: 700;
}
.action-message.is-error {
  color: var(--color-error);
  background: rgba(239, 68, 68, 0.12);
}
.republish-dialog {
  display: grid;
  gap: var(--space-sm);
}
.republish-dialog h2 {
  font-size: var(--fs-xl);
}
.republish-dialog p {
  margin: 0;
  color: var(--color-text-secondary);
  line-height: 1.7;
}
.republish-quota {
  font-weight: 700;
}
.republish-error {
  color: var(--color-error) !important;
}
.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-sm);
  margin-top: var(--space-sm);
}
@media (max-width: 720px) {
  .section-heading {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
