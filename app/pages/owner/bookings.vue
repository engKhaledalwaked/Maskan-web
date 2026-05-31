<template>
  <div class="bookings-page">
    <div class="container-md">
      <h1 class="page-title">{{ $t('booking.incoming_bookings') }}</h1>

      <div v-if="isLoading && !bookings.length" class="loading-state">
        <p>{{ $t('common.loading') }}</p>
      </div>

      <div v-else-if="!bookings.length" class="empty-state">
        <div class="empty-icon"><MaskanIcon name="calendar" size="64px" /></div>
        <h2 class="empty-title">{{ $t('booking.empty_owner_title') }}</h2>
        <p class="empty-desc">{{ $t('booking.empty_owner_desc') }}</p>
      </div>

      <div v-else class="bookings-list">
        <article v-for="b in bookings" :key="b.id" class="booking-card">
          <img :src="b.building?.main_image || defaultImage" :alt="b.building?.name_ar" class="booking-img" />
          <div class="booking-body">
            <div class="booking-header">
              <h3>{{ b.building?.name_ar }}</h3>
              <span class="booking-status" :class="`is-${b.status}`">{{ statusLabel(b.status) }}</span>
            </div>
            <p class="booking-meta">
              <MaskanIcon name="calendar" size="16px" />
              {{ formatDate(b.start_date) }} → {{ formatDate(b.end_date) }}
              · {{ rentalLabel(b.rental_type) }}
            </p>
            <p class="booking-meta">
              <MaskanIcon name="account" size="16px" />
              {{ $t('booking.unit_number') }}: {{ b.unit?.unit_number || '—' }}
            </p>
            <div class="booking-foot">
              <strong>{{ formatPrice(Number(b.total_price)) }}</strong>
              <div v-if="b.status === 'pending'" class="actions">
                <button class="btn btn-ghost btn-sm" :disabled="busyId === b.id" @click="cancel(b.id)">
                  {{ $t('booking.reject') }}
                </button>
                <button class="btn btn-primary btn-sm" :disabled="busyId === b.id" @click="confirm(b.id)">
                  {{ busyId === b.id ? $t('common.loading') : $t('booking.confirm') }}
                </button>
              </div>
              <button
                v-else-if="b.status === 'confirmed'"
                class="btn btn-ghost btn-sm"
                :disabled="busyId === b.id"
                @click="cancel(b.id)"
              >
                {{ $t('booking.cancel') }}
              </button>
            </div>
          </div>
        </article>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'owner', middleware: 'owner' })

const { t, locale } = useI18n()
const { formatPrice } = useUtils()
const { getAuthHeaders } = useAuth()

useHead({ title: () => `${t('booking.incoming_bookings')} — ${t('app.name')}` })

const bookings = ref<any[]>([])
const isLoading = ref(false)
const busyId = ref('')
const defaultImage = '/images/sections/residential-apartments.webp'

async function loadBookings() {
  isLoading.value = true
  try {
    const response = await $fetch<any>('/api/bookings?scope=host', {
      headers: await getAuthHeaders(),
    })
    if (response.success) {
      bookings.value = response.data?.bookings || []
    }
  } finally {
    isLoading.value = false
  }
}

async function confirm(id: string) {
  busyId.value = id
  try {
    await $fetch(`/api/bookings/${id}/confirm`, {
      method: 'POST',
      headers: await getAuthHeaders(),
    })
    await loadBookings()
  } finally {
    busyId.value = ''
  }
}

async function cancel(id: string) {
  busyId.value = id
  try {
    await $fetch(`/api/bookings/${id}/cancel`, {
      method: 'POST',
      headers: await getAuthHeaders(),
    })
    await loadBookings()
  } finally {
    busyId.value = ''
  }
}

function statusLabel(status: string) { return t(`booking.status_${status}`) || status }
function rentalLabel(type: string) { return t(`booking.rental_${type}`) || type }
function formatDate(value: string) {
  return new Date(value).toLocaleDateString(locale.value === 'ar' ? 'ar-JO' : 'en-GB')
}

onMounted(loadBookings)
</script>

<style scoped>
.bookings-page { min-height: 100vh; background: var(--color-bg); padding: var(--space-xl) 0; }
.page-title { font-size: var(--fs-2xl); margin-bottom: var(--space-lg); color: var(--color-text-primary); }

.loading-state, .empty-state { padding: var(--space-2xl) 0; text-align: center; }
.empty-icon { color: var(--color-text-tertiary); margin-bottom: var(--space-md); }
.empty-title { font-size: var(--fs-xl); color: var(--color-text-primary); margin-bottom: var(--space-sm); }
.empty-desc { color: var(--color-text-secondary); }

.bookings-list { display: flex; flex-direction: column; gap: var(--space-md); }

.booking-card {
  display: grid;
  grid-template-columns: 160px 1fr;
  gap: var(--space-md);
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.booking-img { width: 100%; height: 100%; object-fit: cover; aspect-ratio: 4 / 3; }
.booking-body { padding: var(--space-md); display: flex; flex-direction: column; gap: var(--space-xs); }
.booking-header { display: flex; justify-content: space-between; align-items: center; gap: var(--space-sm); }
.booking-header h3 { font-size: var(--fs-md); color: var(--color-text-primary); margin: 0; }
.booking-status { font-size: var(--fs-xs); font-weight: 700; padding: 0.25rem 0.6rem; border-radius: var(--radius-full); }
.booking-status.is-pending { background: rgba(245,158,11,0.12); color: var(--color-warning); }
.booking-status.is-confirmed { background: rgba(16,185,129,0.12); color: var(--color-success); }
.booking-status.is-cancelled { background: rgba(239,68,68,0.12); color: var(--color-error); }
.booking-status.is-completed { background: var(--color-bg); color: var(--color-text-secondary); }

.booking-meta { color: var(--color-text-secondary); font-size: var(--fs-sm); display: inline-flex; align-items: center; gap: var(--space-xs); margin: 0; }
.booking-foot { display: flex; justify-content: space-between; align-items: center; margin-top: auto; padding-top: var(--space-sm); border-top: 1px solid var(--color-border-light); gap: var(--space-sm); }
.actions { display: flex; gap: var(--space-xs); }
.btn-sm { padding: 0.4rem 0.8rem; font-size: var(--fs-xs); }

@media (max-width: 600px) {
  .booking-card { grid-template-columns: 1fr; }
  .booking-img { aspect-ratio: 16 / 10; }
}
</style>
