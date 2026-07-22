<template>
  <aside id="booking-panel" class="booking-panel" aria-labelledby="booking-panel-title">
    <div class="booking-heading">
      <div>
        <p class="booking-kicker">{{ $t('booking.request_kicker') }}</p>
        <h2 id="booking-panel-title" class="booking-title">{{ $t('booking.request_title') }}</h2>
      </div>
      <span v-if="availableUnitsCount" class="availability-count">
        {{ $t('booking.available_units', { count: availableUnitsCount }) }}
      </span>
    </div>

    <p v-if="demo" class="booking-notice booking-notice--demo" role="note">
      <MaskanIcon name="shield" size="20px" />
      <span>{{ $t('booking.demo_disabled') }}</span>
    </p>

    <p v-else-if="!isAvailable" class="booking-notice booking-notice--warning" role="status">
      {{ $t('booking.unavailable') }}
    </p>

    <template v-else>
      <div v-if="bookingUnits.length > 1" class="booking-row">
        <label class="booking-label" for="bp-unit">{{ $t('booking.select_unit') }}</label>
        <select id="bp-unit" v-model="selectedUnitId" class="form-input booking-select">
          <option
            v-for="unit in bookingUnits"
            :key="unit.id"
            :value="unit.id"
            :disabled="!unit.available"
          >
            {{ unitOptionLabel(unit) }}
          </option>
        </select>
        <p v-if="selectedUnit" class="unit-meta">
          <span v-if="selectedUnit.bedrooms !== null">
            {{ selectedUnit.bedrooms }} {{ $t('property.bedrooms_short') }}
          </span>
          <span v-if="selectedUnit.bathrooms !== null">
            {{ selectedUnit.bathrooms }} {{ $t('property.bathrooms_short') }}
          </span>
          <span v-if="selectedUnit.area">{{ selectedUnit.area }} {{ $t('property.area_unit') }}</span>
        </p>
      </div>

      <div v-if="rentalOptions.length > 1" class="booking-row">
        <span id="rental-type-label" class="booking-label">{{ $t('booking.rental_type') }}</span>
        <div class="rental-pills" role="radiogroup" aria-labelledby="rental-type-label">
          <button
            v-for="option in rentalOptions"
            :key="option.value"
            type="button"
            class="rental-pill"
            :class="{ active: rentalType === option.value }"
            :aria-checked="rentalType === option.value"
            role="radio"
            @click="rentalType = option.value"
          >
            <span>{{ option.label }}</span>
            <small>{{ formatPrice(option.price) }}</small>
          </button>
        </div>
      </div>

      <div class="booking-dates">
        <div class="booking-row">
          <label class="booking-label" for="bp-start">{{ $t('booking.start_date') }}</label>
          <input
            id="bp-start"
            v-model="startDate"
            type="date"
            class="form-input booking-date-input"
            :min="minStartDate"
          >
        </div>
        <div class="booking-row">
          <label class="booking-label" for="bp-end">{{ $t('booking.end_date') }}</label>
          <input
            id="bp-end"
            v-model="endDate"
            type="date"
            class="form-input booking-date-input"
            :min="minEndDate"
          >
        </div>
      </div>

      <p class="minimum-stay-note">
        {{ $t('booking.minimum_stay', { count: minimumStayDays }) }}
      </p>

      <div v-if="totalPrice" class="booking-summary" aria-live="polite">
        <div class="booking-summary__row">
          <span>
            {{ $t('booking.price_breakdown', {
              count: periodCount,
              price: formatPrice(unitPrice),
              period: rentalLabel(rentalType),
            }) }}
          </span>
          <strong>{{ formatPrice(totalPrice) }}</strong>
        </div>
        <div class="booking-summary__total">
          <span>{{ $t('booking.estimated_total') }}</span>
          <strong>{{ formatPrice(totalPrice) }}</strong>
        </div>
        <small>{{ $t('booking.no_charge_now') }}</small>
      </div>

      <p v-if="dateError" class="booking-message booking-message--error" role="alert">
        {{ dateError }}
      </p>
      <p v-if="errorMessage" class="booking-message booking-message--error" role="alert">
        {{ errorMessage }}
      </p>
      <p v-if="successMessage" class="booking-message booking-message--success" role="status">
        {{ successMessage }}
      </p>

      <button
        ref="bookingSubmitButton"
        type="button"
        class="btn btn-primary btn-block btn-lg booking-submit"
        :disabled="!canBook || isSubmitting"
        @click="submit"
      >
        {{ isSubmitting ? $t('common.loading') : $t('booking.send_request') }}
      </button>

      <p class="booking-note">
        <MaskanIcon name="shield" size="17px" />
        <span>{{ $t('booking.request_note') }}</span>
      </p>
    </template>

    <Teleport to="body">
      <div
        v-if="showIdRequired"
        class="idreq-overlay"
        role="presentation"
        @click.self="closeIdRequired"
      >
        <div
          ref="idRequiredModal"
          class="idreq-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="id-required-title"
          tabindex="-1"
          @keydown="handleIdRequiredKeydown"
        >
          <span class="idreq-icon"><MaskanIcon name="shield" size="40px" /></span>
          <h3 id="id-required-title" class="idreq-title">{{ $t('id_docs.required_title') }}</h3>
          <p class="idreq-desc">{{ $t('id_docs.required_desc') }}</p>
          <div class="idreq-actions">
            <button type="button" class="btn btn-ghost" @click="closeIdRequired">
              {{ $t('common.cancel') }}
            </button>
            <button type="button" class="btn btn-primary" @click="goVerify">
              {{ $t('id_docs.add') }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </aside>
</template>

<script setup lang="ts">
import {
  MINIMUM_STAY_DAYS,
  addDaysToDateOnly,
  ammanTodayIso,
  billingPeriodCount,
  dateOnlyToDayIndex,
  estimatedBookingTotal,
  minimumEndDate,
  stayLengthInDays,
  type BookingRentalType,
} from '~~/shared/bookingDates'

interface BookingPrices {
  daily: number | null
  weekly: number | null
  monthly: number | null
  yearly: number | null
}

export interface BookingUnit {
  id: string
  unitNumber?: string | null
  status: string
  available: boolean
  bedrooms: number | null
  bathrooms: number | null
  area: number | null
  amenities: string[]
  rentalTypes: BookingRentalType[]
  prices: BookingPrices
}

interface BookableProperty {
  id: string
  unitId?: string
  name?: string
  rentalTypes?: BookingRentalType[]
  prices?: BookingPrices
  availability?: string
  bedrooms?: number
  bathrooms?: number
  area?: number
  amenities?: string[]
}

interface BookingDraft {
  version: 1
  propertyId: string
  unitId: string
  rentalType: BookingRentalType
  startDate: string
  endDate: string
  returnTo: string
  updatedAt: number
}

const props = withDefaults(defineProps<{
  property: BookableProperty
  units?: BookingUnit[]
  demo?: boolean
}>(), {
  units: () => [],
  demo: false,
})
const emit = defineEmits<{
  booked: [bookingId: string]
  unitChanged: [unitId: string]
}>()

const DRAFT_KEY = 'maskan_booking_draft'
const DRAFT_MAX_AGE = 7 * 24 * 60 * 60 * 1000
const router = useRouter()
const route = useRoute()
const localePath = useLocalePath()
const { t } = useI18n()
const { formatPrice } = useUtils()
const { getAuthHeaders, isAuthenticated, user, loadStoredSession } = useAuth()

const idRequiredModal = ref<HTMLElement | null>(null)
const bookingSubmitButton = ref<HTMLButtonElement | null>(null)
const showIdRequired = ref(false)
const isRestoringDraft = ref(false)
const todayInAmman = ammanTodayIso()

const fallbackUnit = computed<BookingUnit | null>(() => {
  if (!props.property.unitId) return null
  const prices = props.property.prices || {
    daily: null,
    weekly: null,
    monthly: null,
    yearly: null,
  }
  return {
    id: props.property.unitId,
    unitNumber: null,
    status: props.property.availability || 'unknown',
    available: props.property.availability === 'available',
    bedrooms: props.property.bedrooms ?? null,
    bathrooms: props.property.bathrooms ?? null,
    area: props.property.area ?? null,
    amenities: props.property.amenities || [],
    rentalTypes: props.property.rentalTypes || [],
    prices,
  }
})

const bookingUnits = computed<BookingUnit[]>(() => {
  return props.units.length ? props.units : (fallbackUnit.value ? [fallbackUnit.value] : [])
})
const availableUnitsCount = computed(() => bookingUnits.value.filter((unit) => unit.available).length)
const selectedUnitId = ref(props.property.unitId || '')
const selectedUnit = computed(() => bookingUnits.value.find((unit) => unit.id === selectedUnitId.value) || null)

const rentalOptions = computed(() => {
  if (!selectedUnit.value) return []
  return selectedUnit.value.rentalTypes
    .filter((type) => Number(selectedUnit.value?.prices[type] || 0) > 0)
    .map((type) => ({
      value: type,
      label: rentalLabel(type),
      price: Number(selectedUnit.value?.prices[type] || 0),
    }))
})

const rentalType = ref<BookingRentalType>('monthly')
const startDate = ref(todayInAmman)
const endDate = ref(minimumEndDate(todayInAmman, rentalType.value))
const isSubmitting = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
let redirectTimer: ReturnType<typeof setTimeout> | null = null
let idRequiredTrigger: HTMLElement | null = null

const isAvailable = computed(() => Boolean(selectedUnit.value?.available && rentalOptions.value.length))
const minStartDate = computed(() => todayInAmman)
const minimumStayDays = computed(() => MINIMUM_STAY_DAYS[rentalType.value])
const minEndDate = computed(() => minimumEndDate(startDate.value, rentalType.value))
const stayDays = computed(() => stayLengthInDays(startDate.value, endDate.value))
const periodCount = computed(() => billingPeriodCount(rentalType.value, startDate.value, endDate.value))
const unitPrice = computed(() => Number(selectedUnit.value?.prices[rentalType.value] || 0))
const totalPrice = computed(() => estimatedBookingTotal(
  unitPrice.value,
  rentalType.value,
  startDate.value,
  endDate.value,
))
const dateError = computed(() => {
  const startIndex = dateOnlyToDayIndex(startDate.value)
  const todayIndex = dateOnlyToDayIndex(todayInAmman)
  if (startIndex === null || todayIndex === null) return t('booking.invalid_date')
  if (startIndex < todayIndex) return t('booking.past_start_date')
  if (!stayDays.value || stayDays.value < minimumStayDays.value) {
    return t('booking.minimum_stay', { count: minimumStayDays.value })
  }
  return ''
})
const canBook = computed(() =>
  !props.demo &&
  isAvailable.value &&
  !dateError.value &&
  totalPrice.value > 0 &&
  Boolean(selectedUnitId.value),
)

watch(bookingUnits, (units) => {
  const current = units.find((unit) => unit.id === selectedUnitId.value && unit.available)
  if (!current) {
    selectedUnitId.value = units.find((unit) => unit.available)?.id || units[0]?.id || ''
  }
}, { immediate: true })

watch(selectedUnitId, (unitId) => {
  if (unitId) emit('unitChanged', unitId)
})

watch(rentalOptions, (options) => {
  if (!options.some((option) => option.value === rentalType.value)) {
    rentalType.value = options[0]?.value || 'monthly'
  }
}, { immediate: true })

watch([startDate, rentalType], () => {
  if (isRestoringDraft.value) return
  const earliestEnd = minEndDate.value
  if (!earliestEnd) return
  const currentEnd = dateOnlyToDayIndex(endDate.value)
  const minimumEnd = dateOnlyToDayIndex(earliestEnd)
  if (currentEnd === null || minimumEnd === null || currentEnd < minimumEnd) {
    endDate.value = earliestEnd
  }
})

watch(rentalType, (_next, previous) => {
  if (!previous || isRestoringDraft.value) return
  endDate.value = minimumEndDate(startDate.value, rentalType.value)
})

watch(
  [selectedUnitId, rentalType, startDate, endDate],
  () => {
    if (!isRestoringDraft.value && !props.demo) persistDraft()
  },
)

watch(showIdRequired, async (open) => {
  if (!open) return
  if (import.meta.client) idRequiredTrigger = document.activeElement as HTMLElement | null
  await nextTick()
  idRequiredModal.value?.focus()
})

function unitOptionLabel(unit: BookingUnit) {
  const number = unit.unitNumber || unit.id.slice(0, 6)
  const availability = unit.available ? t('property.available') : t(`property.${unit.status || 'unknown'}`)
  return `${t('booking.unit_number')} ${number} — ${availability}`
}

function rentalLabel(type: BookingRentalType) {
  return t(`booking.rental_${type}`)
}

function currentReturnTo() {
  return route.fullPath || localePath(`/property/${props.property.id}`)
}

function persistDraft() {
  if (!import.meta.client || !selectedUnitId.value) return
  const draft: BookingDraft = {
    version: 1,
    propertyId: props.property.id,
    unitId: selectedUnitId.value,
    rentalType: rentalType.value,
    startDate: startDate.value,
    endDate: endDate.value,
    returnTo: currentReturnTo(),
    updatedAt: Date.now(),
  }
  localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
}

function restoreDraft() {
  if (!import.meta.client) return
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    if (!raw) return
    const draft = JSON.parse(raw) as BookingDraft
    const isExpired = !draft.updatedAt || Date.now() - draft.updatedAt > DRAFT_MAX_AGE
    if (draft.version !== 1 || draft.propertyId !== props.property.id || isExpired) {
      if (isExpired) localStorage.removeItem(DRAFT_KEY)
      return
    }

    isRestoringDraft.value = true
    if (bookingUnits.value.some((unit) => unit.id === draft.unitId && unit.available)) {
      selectedUnitId.value = draft.unitId
    }
    if (rentalOptions.value.some((option) => option.value === draft.rentalType)) {
      rentalType.value = draft.rentalType
    }
    if (dateOnlyToDayIndex(draft.startDate) !== null && draft.startDate >= todayInAmman) {
      startDate.value = draft.startDate
    }
    const earliest = minimumEndDate(startDate.value, rentalType.value)
    endDate.value = draft.endDate >= earliest ? draft.endDate : earliest
  } catch {
    localStorage.removeItem(DRAFT_KEY)
  } finally {
    isRestoringDraft.value = false
  }
}

function clearDraft() {
  if (import.meta.client) localStorage.removeItem(DRAFT_KEY)
}

function closeIdRequired() {
  dismissIdRequired(true)
}

function dismissIdRequired(restoreFocus: boolean) {
  showIdRequired.value = false
  if (restoreFocus) nextTick(() => (idRequiredTrigger || bookingSubmitButton.value)?.focus())
}

function handleIdRequiredKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    closeIdRequired()
    return
  }
  if (event.key !== 'Tab' || !idRequiredModal.value) return

  const focusable = Array.from(
    idRequiredModal.value.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  )
  if (!focusable.length) {
    event.preventDefault()
    idRequiredModal.value.focus()
    return
  }

  const first = focusable[0]!
  const last = focusable[focusable.length - 1]!
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

function openIdRequired() {
  showIdRequired.value = true
}

async function goVerify() {
  persistDraft()
  dismissIdRequired(false)
  await router.push({
    path: localePath('/account'),
    query: { verify: 'id', returnTo: currentReturnTo() },
  })
}

async function submit() {
  if (!canBook.value || isSubmitting.value) return
  errorMessage.value = ''
  successMessage.value = ''
  persistDraft()

  if (!isAuthenticated.value || !user.value) {
    await loadStoredSession()
  }
  if (!isAuthenticated.value) {
    await router.push({
      path: localePath('/auth/login'),
      query: { returnTo: currentReturnTo() },
    })
    return
  }

  if (!user.value?.hasIdDocuments) {
    openIdRequired()
    return
  }

  isSubmitting.value = true
  try {
    const response = await $fetch<any>('/api/bookings', {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: {
        unitId: selectedUnitId.value,
        rentalType: rentalType.value,
        startDate: startDate.value,
        endDate: endDate.value,
      },
    })

    if (!response.success) {
      if (response.error?.code === 'ID_REQUIRED') {
        openIdRequired()
        return
      }
      errorMessage.value = response.error?.message || t('booking.failed')
      return
    }

    clearDraft()
    const bookingCode = response.data?.bookingCode
    successMessage.value = bookingCode
      ? `${t('booking.success')} (#${bookingCode})`
      : t('booking.success')
    emit('booked', response.data?.bookingId)
    redirectTimer = setTimeout(() => router.push(localePath('/bookings')), 900)
  } catch (error: any) {
    errorMessage.value = error?.data?.error?.message || t('booking.failed')
  } finally {
    isSubmitting.value = false
  }
}

onMounted(restoreDraft)
onBeforeUnmount(() => {
  if (redirectTimer) clearTimeout(redirectTimer)
})
</script>

<style scoped>
.booking-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.booking-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-sm);
}

.booking-kicker {
  margin: 0 0 0.2rem;
  color: var(--color-cta);
  font-size: var(--fs-xs);
  font-weight: 800;
}

.booking-title {
  margin: 0;
  color: var(--color-text-primary);
  font-size: var(--fs-lg);
  line-height: 1.4;
}

.availability-count {
  flex: 0 0 auto;
  padding: 0.3rem 0.55rem;
  border-radius: var(--radius-full);
  background: rgba(16, 185, 129, 0.12);
  color: var(--color-success);
  font-size: var(--fs-xs);
  font-weight: 800;
}

.booking-notice {
  display: flex;
  align-items: flex-start;
  gap: var(--space-xs);
  margin: 0;
  padding: var(--space-md);
  border-radius: var(--radius-md);
  font-size: var(--fs-sm);
  font-weight: 700;
  line-height: 1.7;
}

.booking-notice--warning {
  background: rgba(245, 158, 11, 0.12);
  color: var(--color-warning);
}

.booking-notice--demo {
  border: 1px solid color-mix(in srgb, var(--color-cta) 25%, transparent);
  background: var(--color-cta-light);
  color: var(--color-text-primary);
}

.booking-row {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.booking-label {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  font-weight: 800;
}

.booking-select {
  width: 100%;
}

.unit-meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}

.unit-meta span:not(:last-child)::after {
  content: '·';
  margin-inline-start: var(--space-xs);
  color: var(--color-text-tertiary);
}

.rental-pills {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-xs);
}

.rental-pill {
  display: grid;
  gap: 0.1rem;
  min-width: 0;
  padding: 0.65rem 0.75rem;
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface-elevated, var(--color-surface));
  color: var(--color-text-primary);
  font-size: var(--fs-sm);
  font-weight: 800;
  text-align: start;
}

.rental-pill small {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  font-weight: 700;
}

.rental-pill.active {
  border-color: var(--color-cta);
  background: var(--color-cta-light);
  color: var(--color-cta);
}

.rental-pill.active small { color: inherit; }

.booking-dates {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-sm);
}

.booking-date-input {
  min-width: 0;
  direction: ltr;
  text-align: start;
}

.minimum-stay-note {
  margin: calc(var(--space-xs) * -1) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}

.booking-summary {
  display: grid;
  gap: var(--space-sm);
  padding: var(--space-md);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  background: var(--color-bg);
  color: var(--color-text-primary);
}

.booking-summary__row,
.booking-summary__total {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-sm);
}

.booking-summary__row {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.booking-summary__row strong { color: var(--color-text-primary); white-space: nowrap; }

.booking-summary__total {
  padding-top: var(--space-sm);
  border-top: 1px solid var(--color-border);
  font-weight: 800;
}

.booking-summary__total strong { color: var(--color-cta); font-size: var(--fs-lg); white-space: nowrap; }
.booking-summary small { color: var(--color-text-secondary); line-height: 1.6; }

.booking-message {
  margin: 0;
  padding: var(--space-sm);
  border-radius: var(--radius-sm);
  font-size: var(--fs-sm);
}

.booking-message--error { background: rgba(239, 68, 68, 0.12); color: var(--color-error); }
.booking-message--success { background: rgba(16, 185, 129, 0.12); color: var(--color-success); }

.booking-submit { min-height: 50px; }

.booking-note {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: var(--space-xs);
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: 1.6;
  text-align: start;
}

.idreq-overlay {
  position: fixed;
  inset: 0;
  z-index: 1200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-md);
  background: rgba(4, 12, 24, 0.72);
  backdrop-filter: blur(5px);
}

.idreq-modal {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-sm);
  width: 100%;
  max-width: 390px;
  padding: var(--space-xl);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  outline: none;
  background: var(--color-surface);
  box-shadow: var(--shadow-lg);
  text-align: center;
}

.idreq-icon { color: var(--color-cta); }
.idreq-title { margin: 0; color: var(--color-text-primary); font-size: var(--fs-lg); }
.idreq-desc { margin: 0 0 var(--space-sm); color: var(--color-text-secondary); font-size: var(--fs-sm); line-height: 1.7; }

.idreq-actions {
  display: flex;
  gap: var(--space-sm);
  width: 100%;
}

.idreq-actions .btn { flex: 1; }

@media (max-width: 420px) {
  .booking-dates { grid-template-columns: 1fr; }
  .booking-heading { align-items: flex-start; }
  .availability-count { max-width: 42%; text-align: center; }
}
</style>
