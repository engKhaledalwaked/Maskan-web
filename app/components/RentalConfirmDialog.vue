<template>
  <Teleport to="body">
    <div v-if="activeRentalId" class="modal-overlay" @click.self="close" @keydown.esc="close">
      <section
        class="modal-content rental-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rental-dialog-title"
      >
        <button
          type="button"
          autofocus
          class="modal-close"
          :aria-label="$t('common.close')"
          :disabled="saving"
          @click="close"
        >
          ✕
        </button>
        <h2 id="rental-dialog-title">{{ $t('rentals.confirm_title') }}</h2>

        <p v-if="loading" class="muted">{{ $t('common.loading') }}</p>
        <p v-else-if="error && !rental" class="state error" role="alert">{{ error }}</p>

        <template v-else-if="rental">
          <img class="rental-photo" :src="rental.photo" :alt="rental.title" />
          <dl class="rental-details">
            <div>
              <dt>{{ $t('rentals.property') }}</dt>
              <dd>{{ rental.title }}</dd>
            </div>
            <div v-if="rental.city || rental.address">
              <dt>{{ $t('rentals.location') }}</dt>
              <dd>{{ [rental.city, rental.address].filter(Boolean).join(' - ') }}</dd>
            </div>
            <div>
              <dt>{{ $t('rentals.owner') }}</dt>
              <dd>{{ rental.owner.name }}</dd>
            </div>
            <div v-if="rental.rentAmount !== null">
              <dt>{{ $t('rentals.rent') }}</dt>
              <dd>
                {{ formatPrice(rental.rentAmount) }}
                <span v-if="rental.rentPeriod"> / {{ $t(`owner.rental.${rental.rentPeriod}`) }}</span>
              </dd>
            </div>
            <div v-if="rental.rentStartDate">
              <dt>{{ $t('rentals.start_date') }}</dt>
              <dd>{{ formatDate(rental.rentStartDate) }}</dd>
            </div>
          </dl>

          <p v-if="answered" class="state success" role="status">{{ answered }}</p>
          <template v-else-if="rental.status === 'pending'">
            <p class="question">{{ $t('rentals.confirm_question') }}</p>
            <p v-if="error" class="state error" role="alert">{{ error }}</p>
            <div class="dialog-actions">
              <button type="button" class="btn btn-ghost" :disabled="saving" @click="respond(false)">
                {{ $t('rentals.answer_no') }}
              </button>
              <button type="button" class="btn btn-primary" :disabled="saving" @click="respond(true)">
                {{ saving ? $t('common.loading') : $t('rentals.answer_yes') }}
              </button>
            </div>
          </template>
          <p v-else class="state success">{{ $t('rentals.already_confirmed') }}</p>
        </template>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
const { t } = useI18n()
const { getAuthHeaders } = useAuth()
const { formatPrice, formatDate } = useUtils()
const { activeRentalId, closeRentalConfirmation, markRentalsChanged } = useRentalConfirmation()

const rental = ref<any>(null)
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const answered = ref('')

watch(activeRentalId, async (id) => {
  rental.value = null
  error.value = ''
  answered.value = ''
  if (!id) return
  loading.value = true
  try {
    const response = await $fetch<any>(`/api/rentals/${id}`, { headers: await getAuthHeaders() })
    if (response.success) rental.value = response.data.rental
    else error.value = response.error?.message || t('rentals.unavailable')
  } catch {
    error.value = t('rentals.unavailable')
  } finally {
    loading.value = false
  }
})

function close() {
  if (!saving.value) closeRentalConfirmation()
}

async function respond(accept: boolean) {
  if (!activeRentalId.value) return
  saving.value = true
  error.value = ''
  try {
    const response = await $fetch<any>(`/api/rentals/${activeRentalId.value}/respond`, {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: { accept },
    })
    if (!response.success) {
      error.value = response.error?.message || t('rentals.respond_failed')
      return
    }
    answered.value = accept ? t('rentals.accepted') : t('rentals.declined')
    markRentalsChanged()
  } catch (requestError: any) {
    error.value = requestError?.data?.error?.message || t('rentals.respond_failed')
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.rental-dialog {
  display: grid;
  gap: var(--space-md);
  max-width: 500px;
  max-height: calc(100vh - 2 * var(--space-lg));
  overflow-y: auto;
}
.rental-dialog h2 {
  font-size: var(--fs-xl);
  text-align: center;
}
.rental-photo {
  width: 100%;
  height: 190px;
  object-fit: cover;
  border-radius: var(--radius-md);
}
.rental-details {
  display: grid;
  gap: var(--space-xs);
  margin: 0;
}
.rental-details div {
  display: flex;
  justify-content: space-between;
  gap: var(--space-md);
  padding: var(--space-xs) 0;
  border-bottom: 1px solid var(--color-border-light);
}
.rental-details dt {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}
.rental-details dd {
  margin: 0;
  color: var(--color-text-primary);
  font-weight: 700;
  text-align: end;
}
.question {
  margin: 0;
  font-weight: 800;
  text-align: center;
}
.muted {
  color: var(--color-text-secondary);
  text-align: center;
}
.state {
  margin: 0;
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-md);
  font-weight: 700;
  text-align: center;
}
.state.error {
  color: var(--color-error);
  background: rgba(239, 68, 68, 0.12);
}
.state.success {
  color: var(--color-success);
  background: rgba(16, 185, 129, 0.12);
}
.dialog-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-sm);
}
</style>
