<template>
  <div v-if="rentals.length || requests.length" class="settings-section rentals-section" id="tenant-rentals">
    <h3 class="section-label">{{ $t('rentals.section_title') }}</h3>

    <button
      v-for="request in requests"
      :key="request.id"
      type="button"
      class="rental-request"
      @click="openRentalConfirmation(request.id)"
    >
      <MaskanIcon name="home" size="22px" />
      <span>
        <strong>{{ $t('rentals.request_from', { owner: request.owner.name }) }}</strong>
        <small>{{ request.title }}</small>
      </span>
      <span class="review-label">{{ $t('rentals.review_request') }}</span>
    </button>

    <article v-for="rental in rentals" :key="rental.id" class="rental-card">
      <img :src="rental.photo" :alt="rental.title" />
      <div class="rental-body">
        <strong>{{ rental.title }}</strong>
        <small>{{ [rental.city, rental.address].filter(Boolean).join(' - ') }}</small>
        <dl>
          <div v-if="rental.rentAmount !== null">
            <dt>{{ $t('rentals.rent') }}</dt>
            <dd>
              {{ formatPrice(rental.rentAmount) }}
              <span v-if="rental.rentPeriod"> / {{ $t(`owner.rental.${rental.rentPeriod}`) }}</span>
            </dd>
          </div>
          <div v-if="rental.nextPaymentDate">
            <dt>{{ $t('rentals.next_payment') }}</dt>
            <dd>{{ formatDate(rental.nextPaymentDate) }}</dd>
          </div>
          <div>
            <dt>{{ $t('rentals.owner') }}</dt>
            <dd>
              {{ rental.owner.name }}
              <a v-if="rental.owner.phone" :href="`tel:${rental.owner.phone}`" dir="ltr">{{ rental.owner.phone }}</a>
            </dd>
          </div>
        </dl>
      </div>
    </article>
  </div>
</template>

<script setup lang="ts">
const { getAuthHeaders } = useAuth()
const { formatPrice, formatDate } = useUtils()
const { rentalsVersion, openRentalConfirmation } = useRentalConfirmation()

const rentals = ref<any[]>([])
const requests = ref<any[]>([])

async function load() {
  try {
    const response = await $fetch<any>('/api/rentals', { headers: await getAuthHeaders() })
    rentals.value = response.success ? response.data.rentals : []
    requests.value = response.success ? response.data.requests : []
  } catch {
    rentals.value = []
    requests.value = []
  }
}

onMounted(load)
watch(rentalsVersion, load)
</script>

<style scoped>
.rentals-section {
  display: grid;
  gap: var(--space-sm);
}
/* Mirrors the account page's section heading (its scoped styles don't reach this component). */
.section-label {
  font-size: var(--fs-sm);
  font-weight: 700;
  color: var(--color-text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: var(--space-xs);
}
.rental-request {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  width: 100%;
  padding: var(--space-md);
  border: 1px solid rgba(245, 158, 11, 0.4);
  border-radius: var(--radius-md);
  background: rgba(245, 158, 11, 0.08);
  color: var(--color-text-primary);
  text-align: start;
  cursor: pointer;
}
.rental-request > span:first-of-type {
  display: grid;
  flex: 1;
}
.rental-request small {
  color: var(--color-text-secondary);
}
.review-label {
  color: var(--color-cta);
  font-size: var(--fs-sm);
  font-weight: 800;
}
.rental-card {
  display: grid;
  grid-template-columns: 110px minmax(0, 1fr);
  gap: var(--space-md);
  padding: var(--space-sm);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
}
.rental-card img {
  width: 100%;
  height: 100%;
  min-height: 90px;
  object-fit: cover;
  border-radius: var(--radius-sm);
}
.rental-body {
  display: grid;
  gap: 4px;
  min-width: 0;
}
.rental-body small {
  color: var(--color-text-secondary);
}
.rental-body dl {
  display: grid;
  gap: 2px;
  margin: var(--space-xs) 0 0;
}
.rental-body dl div {
  display: flex;
  justify-content: space-between;
  gap: var(--space-sm);
  font-size: var(--fs-sm);
}
.rental-body dt {
  color: var(--color-text-secondary);
}
.rental-body dd {
  margin: 0;
  font-weight: 700;
  text-align: end;
}
.rental-body dd a {
  display: block;
  color: var(--color-cta);
}
</style>
