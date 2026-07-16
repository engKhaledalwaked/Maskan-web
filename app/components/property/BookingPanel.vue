<template>
  <aside class="booking-panel">
    <h2 class="booking-title">{{ $t('booking.book_now') }}</h2>

    <p v-if="!isAvailable" class="booking-warning">
      {{ $t('booking.unavailable') }}
    </p>

    <template v-else>
      <div v-if="rentalOptions.length > 1" class="booking-row">
        <label class="booking-label">{{ $t('booking.rental_type') }}</label>
        <div class="rental-pills">
          <button
            v-for="option in rentalOptions"
            :key="option.value"
            type="button"
            class="rental-pill"
            :class="{ active: rentalType === option.value }"
            @click="rentalType = option.value"
          >
            {{ option.label }}
            <small>{{ formatPrice(option.price) }}</small>
          </button>
        </div>
      </div>

      <div class="booking-dates">
        <div class="booking-row">
          <label class="booking-label" for="bp-start">{{ $t('booking.start_date') }}</label>
          <input id="bp-start" v-model="startDate" type="date" class="form-input" :min="minStartDate" />
        </div>
        <div class="booking-row">
          <label class="booking-label" for="bp-end">{{ $t('booking.end_date') }}</label>
          <input id="bp-end" v-model="endDate" type="date" class="form-input" :min="minEndDate" />
        </div>
      </div>

      <div v-if="totalPrice" class="booking-summary">
        <span>{{ $t('booking.total') }}</span>
        <strong>{{ formatPrice(totalPrice) }}</strong>
      </div>

      <p v-if="errorMessage" class="booking-error">{{ errorMessage }}</p>
      <p v-if="successMessage" class="booking-success">{{ successMessage }}</p>

      <button
        class="btn btn-primary btn-block btn-lg"
        :disabled="!canBook || isSubmitting"
        @click="submit"
      >
        {{ isSubmitting ? $t('common.loading') : $t('booking.book_now') }}
      </button>

      <p class="booking-note">{{ $t('booking.note') }}</p>
    </template>

    <Teleport to="body">
      <div v-if="showIdRequired" class="idreq-overlay" @click.self="showIdRequired = false">
        <div class="idreq-modal">
          <span class="idreq-icon"><MaskanIcon name="shield" size="40px" /></span>
          <h3 class="idreq-title">{{ $t('id_docs.required_title') }}</h3>
          <p class="idreq-desc">{{ $t('id_docs.required_desc') }}</p>
          <div class="idreq-actions">
            <button type="button" class="btn btn-ghost" @click="showIdRequired = false">{{ $t('common.cancel') }}</button>
            <button type="button" class="btn btn-primary" @click="goVerify">{{ $t('id_docs.add') }}</button>
          </div>
        </div>
      </div>
    </Teleport>
  </aside>
</template>

<script setup lang="ts">
interface Property {
  id: string
  unitId?: string
  rentalTypes?: string[]
  prices?: { daily: number | null; weekly: number | null; monthly: number | null; yearly: number | null }
  availability?: string
}

const props = defineProps<{ property: Property }>()
const emit = defineEmits<{ booked: [bookingId: string] }>()

const router = useRouter()
const localePath = useLocalePath()
const { t } = useI18n()
const { formatPrice } = useUtils()
const { getAuthHeaders, isAuthenticated, user, loadStoredSession } = useAuth()

const showIdRequired = ref(false)

function goVerify() {
  showIdRequired.value = false
  router.push({ path: localePath('/account'), query: { verify: 'id' } })
}

const todayIso = new Date().toISOString().slice(0, 10)
const tomorrowIso = new Date(Date.now() + 86400_000).toISOString().slice(0, 10)

const rentalOptions = computed(() => {
  const types = (props.property.rentalTypes || []).filter((t) => props.property.prices?.[t as keyof typeof props.property.prices])
  return types.map((t) => ({
    value: t,
    label: rentalLabel(t),
    price: props.property.prices![t as keyof typeof props.property.prices] || 0,
  }))
})

const rentalType = ref<string>(rentalOptions.value[0]?.value || 'monthly')
watch(rentalOptions, (next) => {
  if (next.length && !next.find((o) => o.value === rentalType.value)) {
    rentalType.value = next[0].value
  }
})

const startDate = ref(todayIso)
const endDate = ref(tomorrowIso)
const isSubmitting = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

const isAvailable = computed(() => props.property.availability === 'available' && rentalOptions.value.length > 0)
const minStartDate = computed(() => todayIso)
const minEndDate = computed(() => {
  const start = new Date(startDate.value)
  start.setDate(start.getDate() + 1)
  return start.toISOString().slice(0, 10)
})

const totalPrice = computed(() => {
  if (!startDate.value || !endDate.value) return 0
  const start = new Date(startDate.value)
  const end = new Date(endDate.value)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) return 0
  const dayMs = 86400_000
  const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / dayMs))
  const unitPrice = props.property.prices?.[rentalType.value as keyof typeof props.property.prices] || 0
  if (!unitPrice) return 0

  const divisor = rentalType.value === 'daily' ? 1
    : rentalType.value === 'weekly' ? 7
    : rentalType.value === 'monthly' ? 30
    : 365
  return +(unitPrice * Math.max(1, Math.ceil(days / divisor))).toFixed(2)
})

const canBook = computed(() =>
  isAvailable.value &&
  totalPrice.value > 0 &&
  !!props.property.unitId &&
  startDate.value < endDate.value,
)

function rentalLabel(type: string) {
  return t(`booking.rental_${type}`) || type
}

async function submit() {
  if (!canBook.value || isSubmitting.value) return
  errorMessage.value = ''
  successMessage.value = ''

  if (!isAuthenticated.value) {
    await loadStoredSession()
  }
  if (!isAuthenticated.value) {
    await router.push(localePath('/auth/login'))
    return
  }

  // Gate: must have national ID (front + back) on file before booking.
  if (!user.value?.hasIdDocuments) {
    showIdRequired.value = true
    return
  }

  isSubmitting.value = true
  try {
    const response = await $fetch<any>('/api/bookings', {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: {
        unitId: props.property.unitId,
        rentalType: rentalType.value,
        startDate: startDate.value,
        endDate: endDate.value,
      },
    })

    if (!response.success) {
      // Server-side gate (in case the client status was stale).
      if (response.error?.code === 'ID_REQUIRED') {
        showIdRequired.value = true
        return
      }
      errorMessage.value = response.error?.message || t('booking.failed')
      return
    }

    const bookingCode = response.data?.bookingCode
    successMessage.value = bookingCode ? `${t('booking.success')} (#${bookingCode})` : t('booking.success')
    emit('booked', response.data?.bookingId)
    setTimeout(() => router.push(localePath('/bookings')), 1200)
  } catch (err: any) {
    errorMessage.value = err?.data?.error?.message || t('booking.failed')
  } finally {
    isSubmitting.value = false
  }
}
</script>

<style scoped>
.booking-panel {
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  padding: var(--space-lg);
  position: sticky;
  top: var(--space-lg);
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.booking-title {
  font-size: var(--fs-lg);
  color: var(--color-text-primary);
  margin: 0 0 var(--space-sm);
}

.booking-warning {
  background: rgba(245, 158, 11, 0.12);
  color: var(--color-warning);
  padding: var(--space-md);
  border-radius: var(--radius-md);
  font-size: var(--fs-sm);
  font-weight: 600;
  margin: 0;
}

.booking-row {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.booking-label {
  font-size: var(--fs-xs);
  color: var(--color-text-tertiary);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.rental-pills {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
}

.rental-pill {
  flex: 1 0 calc(50% - var(--space-xs));
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 0.65rem 0.75rem;
  border: 1.5px solid var(--color-border);
  background: var(--color-surface);
  border-radius: var(--radius-md);
  color: var(--color-text-primary);
  cursor: pointer;
  font-weight: 700;
  font-size: var(--fs-sm);
  text-align: center;
}

.rental-pill small {
  font-size: var(--fs-xs);
  font-weight: 600;
  color: var(--color-text-secondary);
}

.rental-pill.active {
  border-color: var(--color-cta);
  background: var(--color-cta-light);
  color: var(--color-cta);
}

.rental-pill.active small {
  color: var(--color-cta);
}

.booking-dates {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-sm);
}

.booking-summary {
  display: flex;
  justify-content: space-between;
  padding: var(--space-md);
  background: var(--color-bg);
  border-radius: var(--radius-md);
  font-weight: 700;
  font-size: var(--fs-md);
  color: var(--color-text-primary);
}

.booking-error {
  background: rgba(239, 68, 68, 0.12);
  color: var(--color-error);
  padding: var(--space-sm);
  border-radius: var(--radius-md);
  font-size: var(--fs-sm);
  margin: 0;
}

.booking-success {
  background: rgba(16, 185, 129, 0.12);
  color: var(--color-success);
  padding: var(--space-sm);
  border-radius: var(--radius-md);
  font-size: var(--fs-sm);
  margin: 0;
}

.booking-note {
  font-size: var(--fs-xs);
  color: var(--color-text-tertiary);
  text-align: center;
  margin: 0;
}

@media (max-width: 600px) {
  .booking-dates {
    grid-template-columns: 1fr;
  }
}

.idreq-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-md);
  z-index: 1000;
}

.idreq-modal {
  width: 100%;
  max-width: 380px;
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: var(--space-xl);
  box-shadow: var(--shadow-card);
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-sm);
}

.idreq-icon {
  color: var(--color-cta);
}

.idreq-title {
  font-size: var(--fs-lg);
  font-weight: 700;
  color: var(--color-text-primary);
  margin: 0;
}

.idreq-desc {
  font-size: var(--fs-sm);
  color: var(--color-text-secondary);
  line-height: 1.7;
  margin: 0 0 var(--space-sm);
}

.idreq-actions {
  display: flex;
  gap: var(--space-sm);
  width: 100%;
}

.idreq-actions .btn {
  flex: 1;
}
</style>
