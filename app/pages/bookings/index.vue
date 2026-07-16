<template>
  <div class="bookings-page">
    <div class="container-md">
      <div class="page-heading">
        <p class="page-kicker">{{ $t('booking.tracking_kicker') }}</p>
        <h1 class="page-title">{{ $t('booking.my_bookings') }}</h1>
        <p>{{ $t('booking.tracking_subtitle') }}</p>
      </div>

      <p v-if="actionMessage" class="action-message is-success" role="status">{{ actionMessage }}</p>
      <p v-if="actionError" class="action-message is-error" role="alert">{{ actionError }}</p>

      <div v-if="isLoading && !bookings.length" class="loading-state">
        <p>{{ $t('common.loading') }}</p>
      </div>

      <div v-else-if="!bookings.length" class="empty-state">
        <div class="empty-icon"><MaskanIcon name="calendar" size="64px" /></div>
        <h2 class="empty-title">{{ $t('booking.empty_title') }}</h2>
        <p class="empty-desc">{{ $t('booking.empty_desc') }}</p>
        <NuxtLink :to="localePath('/home')" class="btn btn-primary">{{ $t('booking.browse') }}</NuxtLink>
      </div>

      <div v-else class="bookings-list">
        <article v-for="b in bookings" :key="b.id" class="booking-card">
          <NuxtLink :to="localePath(`/property/${b.building?.id}`)" class="booking-image-link">
            <img :src="b.building?.main_image || defaultImage" :alt="b.building?.name_ar" class="booking-img" />
          </NuxtLink>
          <div class="booking-body">
            <div class="booking-header">
              <NuxtLink :to="localePath(`/property/${b.building?.id}`)"><h3>{{ b.building?.name_ar }}</h3></NuxtLink>
              <span class="booking-status" :class="`is-${b.status}`">{{ statusLabel(b.status) }}</span>
            </div>
            <p v-if="b.booking_code" class="booking-code" dir="ltr">#{{ b.booking_code }}</p>
            <p class="booking-meta">
              <MaskanIcon name="location" size="16px" />
              {{ b.building?.city }} · {{ b.building?.address_text }}
            </p>
            <p class="booking-meta">
              <MaskanIcon name="calendar" size="16px" />
              {{ formatDate(b.start_date) }} → {{ formatDate(b.end_date) }}
              · {{ rentalLabel(b.rental_type) }}
            </p>
            <div class="booking-timeline" :class="{ 'is-cancelled': b.status === 'cancelled' }" :aria-label="$t('booking.timeline_label')">
              <div v-for="step in bookingSteps(b.status)" :key="step.key" class="timeline-step" :class="{ done: step.done, current: step.current }">
                <span class="timeline-dot"><MaskanIcon v-if="step.done" name="check" size="12px" /></span>
                <small>{{ step.label }}</small>
              </div>
            </div>
            <div class="booking-foot">
              <strong>{{ formatPrice(Number(b.total_price)) }}</strong>
              <button
                v-if="['pending','confirmed'].includes(b.status)"
                class="btn btn-ghost btn-sm"
                :disabled="cancelling === b.id"
                @click="askCancel(b)"
              >
                {{ cancelling === b.id ? $t('common.loading') : $t('booking.cancel') }}
              </button>
            </div>
          </div>
        </article>
      </div>
    </div>

    <Teleport to="body">
      <div v-if="bookingToCancel" class="modal-overlay" @click.self="closeCancelDialog">
        <section class="modal-content cancel-dialog" role="alertdialog" aria-modal="true" aria-labelledby="cancel-booking-title">
          <span class="cancel-dialog-icon"><MaskanIcon name="calendar" size="34px" /></span>
          <h2 id="cancel-booking-title">{{ $t('booking.cancel_confirm_title') }}</h2>
          <p>{{ $t('booking.cancel_confirm_desc', { property: bookingToCancel.building?.name_ar || '' }) }}</p>
          <div class="cancel-dialog-actions">
            <button type="button" class="btn btn-secondary" :disabled="cancelling" @click="closeCancelDialog">{{ $t('common.back') }}</button>
            <button type="button" class="btn cancel-confirm-btn" :disabled="cancelling" @click="cancelBooking">
              {{ cancelling ? $t('common.loading') : $t('booking.cancel_confirm_action') }}
            </button>
          </div>
        </section>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'default', middleware: 'auth' })

const { t, locale } = useI18n()
const localePath = useLocalePath()
const { formatPrice } = useUtils()
const { getAuthHeaders } = useAuth()

useHead({ title: () => `${t('booking.my_bookings')} — ${t('app.name')}` })

const bookings = ref<any[]>([])
const isLoading = ref(false)
const cancelling = ref('')
const bookingToCancel = ref<any>(null)
const actionMessage = ref('')
const actionError = ref('')
const defaultImage = '/images/sections/residential-apartments.webp'

async function loadBookings() {
  isLoading.value = true
  try {
    const response = await $fetch<any>('/api/bookings', {
      headers: await getAuthHeaders(),
    })
    if (response.success) {
      bookings.value = response.data?.bookings || []
    } else {
      actionError.value = response.error?.message || t('booking.load_failed')
    }
  } catch (error: any) {
    actionError.value = error?.data?.error?.message || t('booking.load_failed')
  } finally {
    isLoading.value = false
  }
}

function askCancel(booking: any) {
  actionError.value = ''
  actionMessage.value = ''
  bookingToCancel.value = booking
}

function closeCancelDialog() {
  if (!cancelling.value) bookingToCancel.value = null
}

async function cancelBooking() {
  if (!bookingToCancel.value || cancelling.value) return
  const id = bookingToCancel.value.id
  cancelling.value = id
  try {
    const response = await $fetch<any>(`/api/bookings/${id}/cancel`, {
      method: 'POST',
      headers: await getAuthHeaders(),
    })
    if (!response.success) {
      actionError.value = response.error?.message || t('booking.action_failed')
      return
    }
    bookingToCancel.value = null
    actionMessage.value = t('booking.tenant_cancel_success')
    await loadBookings()
  } catch (error: any) {
    actionError.value = error?.data?.error?.message || t('booking.action_failed')
  } finally {
    cancelling.value = ''
  }
}

function bookingSteps(status: string) {
  if (status === 'cancelled') {
    return [
      { key: 'requested', label: t('booking.step_requested'), done: true, current: false },
      { key: 'cancelled', label: t('booking.step_cancelled'), done: false, current: true },
    ]
  }
  const order = ['pending', 'confirmed', 'completed']
  const currentIndex = order.indexOf(status)
  return [
    { key: 'pending', label: t('booking.step_requested'), done: currentIndex > 0, current: currentIndex === 0 },
    { key: 'confirmed', label: t('booking.step_confirmed'), done: currentIndex > 1, current: currentIndex === 1 },
    { key: 'completed', label: t('booking.step_completed'), done: currentIndex >= 2, current: currentIndex === 2 },
  ]
}

function statusLabel(status: string) {
  return t(`booking.status_${status}`) || status
}

function rentalLabel(type: string) {
  return t(`booking.rental_${type}`) || type
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(locale.value === 'ar' ? 'ar-JO' : 'en-GB')
}

onMounted(loadBookings)
</script>

<style scoped>
.bookings-page { min-height: 100vh; background: var(--color-bg); padding: var(--space-xl) 0; }
.page-title { font-size: var(--fs-2xl); margin-bottom: var(--space-lg); color: var(--color-text-primary); }
.page-heading { margin-bottom: var(--space-xl); }
.page-heading .page-title { margin: 2px 0 var(--space-xs); }
.page-heading > p:last-child { color: var(--color-text-secondary); }
.page-kicker { color: var(--color-cta); font-size: var(--fs-xs); font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; }
.action-message { margin-bottom: var(--space-md); padding: var(--space-sm) var(--space-md); border-radius: var(--radius-md); font-size: var(--fs-sm); font-weight: 700; }
.action-message.is-success { background: rgba(16,185,129,0.12); color: var(--color-success); }
.action-message.is-error { background: rgba(239,68,68,0.12); color: var(--color-error); }

.loading-state, .empty-state { padding: var(--space-2xl) 0; text-align: center; }
.empty-icon { color: var(--color-text-tertiary); margin-bottom: var(--space-md); }
.empty-title { font-size: var(--fs-xl); color: var(--color-text-primary); margin-bottom: var(--space-sm); }
.empty-desc { color: var(--color-text-secondary); margin-bottom: var(--space-lg); }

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

.booking-image-link { display: block; min-height: 100%; overflow: hidden; }
.booking-img { width: 100%; height: 100%; object-fit: cover; aspect-ratio: 4 / 3; }
.booking-body { padding: var(--space-md); display: flex; flex-direction: column; gap: var(--space-xs); }
.booking-header { display: flex; justify-content: space-between; align-items: center; gap: var(--space-sm); }
.booking-header h3 { font-size: var(--fs-md); color: var(--color-text-primary); margin: 0; }
.booking-status { font-size: var(--fs-xs); font-weight: 700; padding: 0.25rem 0.6rem; border-radius: var(--radius-full); }
.booking-status.is-pending { background: rgba(245,158,11,0.12); color: var(--color-warning); }
.booking-status.is-confirmed { background: rgba(16,185,129,0.12); color: var(--color-success); }
.booking-status.is-cancelled { background: rgba(239,68,68,0.12); color: var(--color-error); }
.booking-status.is-completed { background: var(--color-bg); color: var(--color-text-secondary); }

.booking-code { font-family: var(--font-mono, monospace); font-size: var(--fs-xs); font-weight: 700; letter-spacing: 0.05em; color: var(--color-primary); margin: 0; }
.booking-meta { color: var(--color-text-secondary); font-size: var(--fs-sm); display: inline-flex; align-items: center; gap: var(--space-xs); margin: 0; }
.booking-timeline { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0; margin: var(--space-sm) 0; }
.booking-timeline.is-cancelled { grid-template-columns: repeat(2, 1fr); }
.timeline-step { position: relative; display: grid; justify-items: center; gap: 4px; color: var(--color-text-tertiary); text-align: center; }
.timeline-step:not(:last-child)::after { content: ''; position: absolute; top: 8px; inset-inline-start: 50%; width: 100%; height: 2px; background: var(--color-border); z-index: 0; }
.timeline-dot { position: relative; z-index: 1; width: 18px; height: 18px; display: grid; place-items: center; border-radius: 50%; border: 2px solid var(--color-border); background: var(--color-surface); }
.timeline-step.done, .timeline-step.current { color: var(--color-primary); font-weight: 700; }
.timeline-step.done .timeline-dot { border-color: var(--color-success); background: var(--color-success); }
.timeline-step.done:not(:last-child)::after { background: var(--color-success); }
.timeline-step.current .timeline-dot { border-color: var(--color-cta); box-shadow: 0 0 0 4px var(--color-cta-light); }
.booking-timeline.is-cancelled .timeline-step.current, .booking-timeline.is-cancelled .timeline-step.current .timeline-dot { color: var(--color-error); border-color: var(--color-error); }
.booking-foot { display: flex; justify-content: space-between; align-items: center; margin-top: auto; padding-top: var(--space-sm); border-top: 1px solid var(--color-border-light); }
.btn-sm { padding: 0.4rem 0.8rem; font-size: var(--fs-xs); }

.cancel-dialog { max-width: 440px; text-align: center; }
.cancel-dialog-icon { width: 64px; height: 64px; display: grid; place-items: center; margin: 0 auto var(--space-md); border-radius: 50%; color: var(--color-error); background: rgba(239,68,68,0.1); }
.cancel-dialog h2 { font-size: var(--fs-xl); margin-bottom: var(--space-sm); }
.cancel-dialog p { color: var(--color-text-secondary); line-height: 1.8; }
.cancel-dialog-actions { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-sm); margin-top: var(--space-xl); }
.cancel-confirm-btn { color: #fff; background: var(--color-error); }

@media (max-width: 600px) {
  .booking-card { grid-template-columns: 1fr; }
  .booking-img { aspect-ratio: 16 / 10; }
  .cancel-dialog-actions { grid-template-columns: 1fr; }
}
</style>
