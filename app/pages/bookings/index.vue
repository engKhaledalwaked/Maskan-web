<template>
  <div class="bookings-page">
    <div class="container-md">
      <div class="page-heading">
        <p class="page-kicker">{{ $t('booking.tracking_kicker') }}</p>
        <h1 class="page-title">{{ $t('booking.my_bookings') }}</h1>
        <p>{{ $t('booking.tracking_subtitle') }}</p>
      </div>

      <p v-if="actionMessage" ref="actionMessageEl" class="action-message is-success" role="status" tabindex="-1">
        {{ actionMessage }}
      </p>
      <p v-if="actionError && bookings.length" class="action-message is-error" role="alert">{{ actionError }}</p>

      <div v-if="bookings.length" class="booking-tabs" role="tablist" :aria-label="$t('booking.filter_label')">
        <button
          v-for="tab in bookingTabs"
          :key="tab.key"
          type="button"
          role="tab"
          class="booking-tab"
          :class="{ active: activeTab === tab.key }"
          :aria-selected="activeTab === tab.key"
          @click="activeTab = tab.key"
        >
          {{ tab.label }} <bdi>{{ tab.count }}</bdi>
        </button>
      </div>

      <div v-if="isLoading && !bookings.length" class="loading-state">
        <p>{{ $t('common.loading') }}</p>
      </div>

      <div v-else-if="actionError && !bookings.length" class="empty-state error-state" role="alert">
        <div class="empty-icon"><MaskanIcon name="support" size="54px" /></div>
        <h2 class="empty-title">{{ actionError }}</h2>
        <button type="button" class="btn btn-secondary" @click="loadBookings">{{ $t('common.retry') }}</button>
      </div>

      <div v-else-if="!bookings.length" class="empty-state">
        <div class="empty-icon"><MaskanIcon name="calendar" size="64px" /></div>
        <h2 class="empty-title">{{ $t('booking.empty_title') }}</h2>
        <p class="empty-desc">{{ $t('booking.empty_desc') }}</p>
        <NuxtLink :to="localePath('/home')" class="btn btn-primary">{{ $t('booking.browse') }}</NuxtLink>
      </div>

      <div v-else-if="!filteredBookings.length" class="empty-state compact">
        <div class="empty-icon"><MaskanIcon name="filter" size="48px" /></div>
        <h2 class="empty-title">{{ $t('booking.empty_filter_title') }}</h2>
        <p class="empty-desc">{{ $t('booking.empty_filter_desc') }}</p>
        <button type="button" class="btn btn-secondary" @click="activeTab = 'all'">{{ $t('booking.tab_all') }}</button>
      </div>

      <div v-else class="bookings-list">
        <article
          v-for="b in filteredBookings"
          :id="`booking-${b.id}`"
          :key="b.id"
          class="booking-card"
          :class="{ 'is-focused': b.id === focusedId }"
        >
          <NuxtLink :to="localePath(`/property/${b.building?.id}`)" class="booking-image-link">
            <img :src="b.building?.main_image || defaultImage" :alt="propertyName(b)" class="booking-img" />
          </NuxtLink>
          <div class="booking-body">
            <div class="booking-header">
              <NuxtLink :to="localePath(`/property/${b.building?.id}`)"
                ><h3>{{ propertyName(b) }}</h3></NuxtLink
              >
              <span class="booking-status" :class="`is-${b.status}`">{{ statusLabel(b.status) }}</span>
            </div>
            <p v-if="b.booking_code" class="booking-code" dir="ltr">#{{ b.booking_code }}</p>
            <p class="booking-meta">
              <MaskanIcon name="location" size="16px" />
              {{ cityLabel(b.building?.city)
              }}<template v-if="b.building?.address_text"> · {{ b.building.address_text }}</template>
            </p>
            <p v-if="b.unit?.unit_number" class="booking-meta">
              <MaskanIcon name="home" size="16px" />
              {{ $t('booking.unit_number') }} <bdi>{{ b.unit.unit_number }}</bdi>
            </p>
            <p class="booking-meta">
              <MaskanIcon name="calendar" size="16px" />
              <bdi>{{ formatDate(b.start_date) }}</bdi> → <bdi>{{ formatDate(b.end_date) }}</bdi> ·
              {{ rentalLabel(b.rental_type) }}
            </p>
            <div class="next-action">
              <span><MaskanIcon name="arrows" size="17px" />{{ $t('booking.next_action') }}</span>
              <strong>{{ nextActionLabel(b) }}</strong>
            </div>
            <div
              class="booking-timeline"
              :class="{ 'is-cancelled': b.status === 'cancelled' }"
              :aria-label="$t('booking.timeline_label')"
            >
              <div
                v-for="step in bookingSteps(b.status)"
                :key="step.key"
                class="timeline-step"
                :class="{ done: step.done, current: step.current }"
              >
                <span class="timeline-dot"><MaskanIcon v-if="step.done" name="check" size="12px" /></span>
                <small>{{ step.label }}</small>
              </div>
            </div>
            <div class="booking-foot">
              <strong>{{ formatPrice(Number(b.total_price)) }}</strong>
              <div class="booking-actions">
                <a
                  v-if="b.status === 'confirmed' && b.building?.contact_phone"
                  class="btn btn-secondary btn-sm"
                  :href="`tel:${phoneHref(b.building.contact_phone)}`"
                  >{{ $t('booking.contact_owner') }}</a
                >
                <NuxtLink
                  v-if="['completed', 'cancelled'].includes(b.status)"
                  :to="localePath(`/property/${b.building?.id}`)"
                  class="btn btn-secondary btn-sm"
                  >{{ $t('booking.book_again') }}</NuxtLink
                >
                <NuxtLink
                  v-if="b.status === 'completed' && !b.reviewed"
                  :to="`${localePath(`/property/${b.building?.id}`)}#reviews`"
                  class="btn btn-secondary btn-sm"
                  >{{ $t('booking.leave_review') }}</NuxtLink
                >
                <button
                  v-if="['pending', 'confirmed'].includes(b.status)"
                  type="button"
                  class="btn btn-ghost btn-sm"
                  :disabled="cancelling === b.id"
                  @click="askCancel(b, $event)"
                >
                  {{ cancelling === b.id ? $t('common.loading') : $t('booking.cancel') }}
                </button>
              </div>
            </div>
            <a
              class="booking-support"
              :href="`mailto:support@maskan.app?subject=${encodeURIComponent(`Booking ${b.booking_code || b.id}`)}`"
              >{{ $t('booking.need_help') }}</a
            >
          </div>
        </article>
      </div>
    </div>

    <Teleport to="body">
      <div
        v-if="bookingToCancel"
        class="modal-overlay"
        @click.self="closeCancelDialog"
        @keydown.esc="closeCancelDialog"
      >
        <section
          ref="cancelDialogEl"
          class="modal-content cancel-dialog"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="cancel-booking-title"
          tabindex="-1"
          @keydown="onCancelDialogKeydown"
        >
          <span class="cancel-dialog-icon"><MaskanIcon name="calendar" size="34px" /></span>
          <h2 id="cancel-booking-title">{{ $t('booking.cancel_confirm_title') }}</h2>
          <p>{{ $t('booking.cancel_confirm_desc', { property: propertyName(bookingToCancel) }) }}</p>
          <div class="cancel-dialog-actions">
            <button
              type="button"
              autofocus
              class="btn btn-secondary"
              :disabled="!!cancelling"
              @click="closeCancelDialog"
            >
              {{ $t('common.back') }}
            </button>
            <button type="button" class="btn cancel-confirm-btn" :disabled="!!cancelling" @click="cancelBooking">
              {{ cancelling ? $t('common.loading') : $t('booking.cancel_confirm_action') }}
            </button>
          </div>
        </section>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { getPublicDemoCatalogCopy } from '~~/shared/demoProperties'

definePageMeta({ layout: 'default', middleware: 'auth' })

const { t, locale } = useI18n()
const localePath = useLocalePath()
const { formatPrice, formatDate } = useUtils()
const { getAuthHeaders } = useAuth()

useHead({ title: () => `${t('booking.my_bookings')} — ${t('app.name')}` })

const bookings = ref<any[]>([])
const activeTab = ref<'all' | 'pending' | 'upcoming' | 'past' | 'cancelled'>('all')
const isLoading = ref(false)
const cancelling = ref('')
const bookingToCancel = ref<any>(null)
const actionMessage = ref('')
const actionError = ref('')
const actionMessageEl = ref<HTMLElement>()
const cancelDialogEl = ref<HTMLElement>()
let cancelReturnFocus: HTMLElement | null = null
const defaultImage = '/images/sections/residential-apartments.webp'

const bookingTabs = computed(() => [
  { key: 'all' as const, label: t('booking.tab_all'), count: bookings.value.length },
  {
    key: 'pending' as const,
    label: t('booking.tab_pending'),
    count: bookings.value.filter((b) => b.status === 'pending').length,
  },
  { key: 'upcoming' as const, label: t('booking.tab_upcoming'), count: bookings.value.filter(isUpcoming).length },
  { key: 'past' as const, label: t('booking.tab_past'), count: bookings.value.filter(isPast).length },
  {
    key: 'cancelled' as const,
    label: t('booking.tab_cancelled'),
    count: bookings.value.filter((b) => b.status === 'cancelled').length,
  },
])

const filteredBookings = computed(() => {
  if (activeTab.value === 'all') return bookings.value
  if (activeTab.value === 'pending') return bookings.value.filter((b) => b.status === 'pending')
  if (activeTab.value === 'upcoming') return bookings.value.filter(isUpcoming)
  if (activeTab.value === 'past') return bookings.value.filter(isPast)
  return bookings.value.filter((b) => b.status === 'cancelled')
})

async function loadBookings() {
  isLoading.value = true
  actionError.value = ''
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

function askCancel(booking: any, event: MouseEvent) {
  actionError.value = ''
  actionMessage.value = ''
  cancelReturnFocus = event.currentTarget instanceof HTMLElement ? event.currentTarget : null
  bookingToCancel.value = booking
  nextTick(() => {
    const firstButton = cancelDialogEl.value?.querySelector<HTMLElement>('button:not([disabled])')
    ;(firstButton || cancelDialogEl.value)?.focus()
  })
}

function closeCancelDialog() {
  if (cancelling.value) return
  bookingToCancel.value = null
  nextTick(() => {
    if (cancelReturnFocus?.isConnected) cancelReturnFocus.focus()
    cancelReturnFocus = null
  })
}

function onCancelDialogKeydown(event: KeyboardEvent) {
  if (event.key !== 'Tab' || !cancelDialogEl.value) return
  const focusable = Array.from(
    cancelDialogEl.value.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((element) => element.offsetParent !== null)
  if (!focusable.length) {
    event.preventDefault()
    cancelDialogEl.value.focus()
    return
  }
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last?.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first?.focus()
  }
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
    cancelReturnFocus = null
    actionMessage.value = t('booking.tenant_cancel_success')
    await loadBookings()
    await nextTick()
    actionMessageEl.value?.focus()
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

function propertyName(booking: any) {
  const demoCopy = getPublicDemoCatalogCopy(booking.building?.id, booking.building?.category, locale.value)
  if (demoCopy) return demoCopy.name
  if (locale.value === 'en')
    return booking.building?.name_en || booking.building?.name_ar || t('booking.unknown_property')
  return booking.building?.name_ar || booking.building?.name_en || t('booking.unknown_property')
}

function cityLabel(city?: string) {
  if (!city) return ''
  const key = `cities.${String(city).toLowerCase()}`
  const translated = t(key)
  return translated === key ? city : translated
}

function dayStart(value = new Date()) {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime()
}

function isUpcoming(booking: any) {
  return booking.status === 'confirmed' && new Date(booking.end_date).getTime() >= dayStart()
}

function isPast(booking: any) {
  return (
    booking.status === 'completed' ||
    (booking.status === 'confirmed' && new Date(booking.end_date).getTime() < dayStart())
  )
}

function nextActionLabel(booking: any) {
  if (booking.status === 'pending') return t('booking.next_waiting_owner')
  if (booking.status === 'confirmed' && isUpcoming(booking)) return t('booking.next_prepare_arrival')
  if (booking.status === 'completed') return t(booking.reviewed ? 'booking.next_reviewed' : 'booking.next_review')
  if (booking.status === 'cancelled') return t('booking.next_rebook')
  return t('booking.next_contact_support')
}

function phoneHref(phone: string) {
  const digits = String(phone).replace(/[^\d+]/g, '')
  if (digits.startsWith('+')) return digits
  if (digits.startsWith('962')) return `+${digits}`
  return `+962${digits.replace(/^0/, '')}`
}

const { focusedId, scrollToFocused } = useFocusedBooking()
onMounted(async () => {
  await loadBookings()
  scrollToFocused()
})
</script>

<style scoped>
.bookings-page {
  min-height: 100vh;
  background: var(--color-bg);
  padding: var(--space-xl) 0;
}
.page-title {
  font-size: var(--fs-2xl);
  margin-bottom: var(--space-lg);
  color: var(--color-text-primary);
}
.page-heading {
  margin-bottom: var(--space-xl);
}
.page-heading .page-title {
  margin: 2px 0 var(--space-xs);
}
.page-heading > p:last-child {
  color: var(--color-text-secondary);
}
.page-kicker {
  color: var(--color-cta);
  font-size: var(--fs-xs);
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
.action-message {
  margin-bottom: var(--space-md);
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-md);
  font-size: var(--fs-sm);
  font-weight: 700;
}
.action-message.is-success {
  background: rgba(16, 185, 129, 0.12);
  color: var(--color-success);
}
.action-message.is-error {
  background: rgba(239, 68, 68, 0.12);
  color: var(--color-error);
}
.booking-tabs {
  display: flex;
  gap: var(--space-xs);
  margin-bottom: var(--space-lg);
  padding: 0.3rem;
  overflow-x: auto;
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  scrollbar-width: none;
}
.booking-tab {
  flex: 0 0 auto;
  padding: 0.6rem 0.85rem;
  border: 0;
  border-radius: var(--radius-md);
  color: var(--color-text-secondary);
  background: transparent;
  font-weight: 700;
  cursor: pointer;
}
.booking-tab.active {
  color: var(--color-primary);
  background: var(--color-bg);
  box-shadow: var(--shadow-sm);
}

.loading-state,
.empty-state {
  padding: var(--space-2xl) 0;
  text-align: center;
}
.empty-state.compact {
  padding: var(--space-xl);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}
.empty-icon {
  color: var(--color-text-tertiary);
  margin-bottom: var(--space-md);
}
.empty-title {
  font-size: var(--fs-xl);
  color: var(--color-text-primary);
  margin-bottom: var(--space-sm);
}
.empty-desc {
  color: var(--color-text-secondary);
  margin-bottom: var(--space-lg);
}

.bookings-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.booking-card {
  display: grid;
  grid-template-columns: 160px 1fr;
  gap: var(--space-md);
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  overflow: hidden;
}
.booking-card.is-focused {
  outline: 2px solid var(--color-cta);
  outline-offset: 2px;
}

.booking-image-link {
  display: block;
  min-height: 100%;
  overflow: hidden;
}
.booking-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  aspect-ratio: 4 / 3;
}
.booking-body {
  padding: var(--space-md);
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}
.booking-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-sm);
}
.booking-header h3 {
  font-size: var(--fs-md);
  color: var(--color-text-primary);
  margin: 0;
}
.booking-status {
  font-size: var(--fs-xs);
  font-weight: 700;
  padding: 0.25rem 0.6rem;
  border-radius: var(--radius-full);
}
.booking-status.is-pending {
  background: rgba(245, 158, 11, 0.12);
  color: var(--color-warning);
}
.booking-status.is-confirmed {
  background: rgba(16, 185, 129, 0.12);
  color: var(--color-success);
}
.booking-status.is-cancelled {
  background: rgba(239, 68, 68, 0.12);
  color: var(--color-error);
}
.booking-status.is-completed {
  background: var(--color-bg);
  color: var(--color-text-secondary);
}

.booking-code {
  font-family: var(--font-mono, monospace);
  font-size: var(--fs-xs);
  font-weight: 700;
  letter-spacing: 0.05em;
  color: var(--color-primary);
  margin: 0;
}
.booking-meta {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  margin: 0;
}
.next-action {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  margin-top: var(--space-xs);
  padding: 0.65rem 0.75rem;
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  font-size: var(--fs-xs);
}
.next-action span {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  color: var(--color-text-secondary);
}
.next-action strong {
  color: var(--color-primary);
  text-align: end;
}
.booking-timeline {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0;
  margin: var(--space-sm) 0;
}
.booking-timeline.is-cancelled {
  grid-template-columns: repeat(2, 1fr);
}
.timeline-step {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 4px;
  color: var(--color-text-tertiary);
  text-align: center;
}
.timeline-step:not(:last-child)::after {
  content: '';
  position: absolute;
  top: 8px;
  inset-inline-start: 50%;
  width: 100%;
  height: 2px;
  background: var(--color-border);
  z-index: 0;
}
.timeline-dot {
  position: relative;
  z-index: 1;
  width: 18px;
  height: 18px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  border: 2px solid var(--color-border);
  background: var(--color-surface);
}
.timeline-step.done,
.timeline-step.current {
  color: var(--color-primary);
  font-weight: 700;
}
.timeline-step.done .timeline-dot {
  border-color: var(--color-success);
  background: var(--color-success);
}
.timeline-step.done:not(:last-child)::after {
  background: var(--color-success);
}
.timeline-step.current .timeline-dot {
  border-color: var(--color-cta);
  box-shadow: 0 0 0 4px var(--color-cta-light);
}
.booking-timeline.is-cancelled .timeline-step.current,
.booking-timeline.is-cancelled .timeline-step.current .timeline-dot {
  color: var(--color-error);
  border-color: var(--color-error);
}
.booking-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: auto;
  padding-top: var(--space-sm);
  border-top: 1px solid var(--color-border-light);
}
.booking-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--space-xs);
}
.booking-support {
  align-self: flex-end;
  color: var(--color-text-tertiary);
  font-size: var(--fs-xs);
  text-decoration: underline;
}
.btn-sm {
  padding: 0.4rem 0.8rem;
  font-size: var(--fs-xs);
}

.cancel-dialog {
  max-width: 440px;
  text-align: center;
}
.cancel-dialog-icon {
  width: 64px;
  height: 64px;
  display: grid;
  place-items: center;
  margin: 0 auto var(--space-md);
  border-radius: 50%;
  color: var(--color-error);
  background: rgba(239, 68, 68, 0.1);
}
.cancel-dialog h2 {
  font-size: var(--fs-xl);
  margin-bottom: var(--space-sm);
}
.cancel-dialog p {
  color: var(--color-text-secondary);
  line-height: 1.8;
}
.cancel-dialog-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-sm);
  margin-top: var(--space-xl);
}
.cancel-confirm-btn {
  color: #fff;
  background: var(--color-error);
}

@media (max-width: 600px) {
  .booking-card {
    grid-template-columns: 1fr;
  }
  .booking-img {
    aspect-ratio: 16 / 10;
  }
  .cancel-dialog-actions {
    grid-template-columns: 1fr;
  }
  .booking-foot {
    align-items: flex-start;
    flex-direction: column;
    gap: var(--space-sm);
  }
  .booking-actions {
    width: 100%;
    justify-content: flex-start;
  }
  .booking-support {
    align-self: flex-start;
  }
}
</style>
