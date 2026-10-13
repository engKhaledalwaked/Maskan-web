<template>
  <div class="billing-page">
    <div class="container-md">
      <header class="page-head">
        <h1>{{ $t('billing.title') }}</h1>
        <NuxtLink :to="localePath('/owner/subscription')" class="btn btn-ghost">
          {{ $t('billing.manage_plan') }}
        </NuxtLink>
      </header>

      <div v-if="callbackStatus" class="status-banner" :class="`is-${callbackStatus}`">
        {{ $t(`billing.callback_${callbackStatus}`) }}
      </div>

      <div v-if="isLoading && !payments.length" class="empty-state">
        <p>{{ $t('common.loading') }}</p>
      </div>

      <div v-else-if="!payments.length" class="empty-state empty-billing">
        <div class="empty-icon"><MaskanIcon name="wallet" size="64px" /></div>
        <h2>{{ $t('billing.empty_title') }}</h2>
        <p>{{ $t('subscription.subtitle') }}</p>
        <NuxtLink :to="localePath('/owner/subscription')" class="btn btn-primary">
          {{ $t('billing.manage_plan') }}
        </NuxtLink>
      </div>

      <table v-else class="billing-table">
        <thead>
          <tr>
            <th>{{ $t('billing.date') }}</th>
            <th>{{ $t('billing.purpose') }}</th>
            <th>{{ $t('billing.amount') }}</th>
            <th>{{ $t('billing.status') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in payments" :key="p.id">
            <td>{{ formatDate(p.created_at) }}</td>
            <td>{{ $t(`billing.purpose_${p.purpose}`) }}</td>
            <td>{{ formatPrice(Number(p.amount)) }}</td>
            <td>
              <span class="status-pill" :class="`is-${p.status}`">
                {{
                  p.status === 'pending' && p.gateway_provider === 'cliq'
                    ? $t('billing.status_awaiting_confirmation')
                    : $t(`billing.status_${p.status}`)
                }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'owner', middleware: 'owner' })

const { t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const { formatPrice, formatDate } = useUtils()
const { getAuthHeaders } = useAuth()

useHead({ title: () => `${t('billing.title')} — ${t('app.name')}` })

const payments = ref<any[]>([])
const isLoading = ref(false)
const callbackStatus = computed(() => {
  const s = String(route.query.status || '')
  return ['success', 'failed', 'cancelled', 'pending', 'cliq'].includes(s) ? s : ''
})

async function load() {
  isLoading.value = true
  try {
    const response = await $fetch<any>('/api/payments', {
      headers: await getAuthHeaders(),
    })
    if (response.success) payments.value = response.data?.payments || []
  } finally {
    isLoading.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.billing-page {
  min-height: 100vh;
  background: var(--color-bg);
  padding: var(--space-xl) 0;
}
.page-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--space-lg);
}
.page-head h1 {
  font-size: var(--fs-2xl);
  color: var(--color-text-primary);
  margin: 0;
}

.status-banner {
  margin-bottom: var(--space-md);
  padding: var(--space-md);
  border-radius: var(--radius-md);
  font-size: var(--fs-sm);
}
.status-banner.is-success {
  background: rgba(16, 185, 129, 0.12);
  color: var(--color-success);
}
.status-banner.is-failed,
.status-banner.is-cancelled {
  background: rgba(239, 68, 68, 0.12);
  color: var(--color-error);
}
.status-banner.is-pending,
.status-banner.is-cliq {
  background: var(--color-cta-light);
  color: var(--color-cta);
}

.empty-state {
  text-align: center;
  padding: var(--space-2xl) 0;
  color: var(--color-text-secondary);
}
.empty-billing {
  min-height: 320px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: var(--space-sm);
  padding: var(--space-xl);
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
}
.empty-billing h2 {
  color: var(--color-text-primary);
  font-size: var(--fs-xl);
}
.empty-billing p {
  max-width: 460px;
}
.empty-icon {
  color: var(--color-text-tertiary);
  margin-bottom: var(--space-md);
}

.billing-table {
  width: 100%;
  border-collapse: collapse;
  background: var(--color-surface);
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--color-border-light);
}
.billing-table th,
.billing-table td {
  padding: var(--space-sm) var(--space-md);
  text-align: start;
  font-size: var(--fs-sm);
}
.billing-table th {
  background: var(--color-bg);
  color: var(--color-text-secondary);
  font-weight: 700;
}
.billing-table tr {
  border-bottom: 1px solid var(--color-border-light);
}
.billing-table tr:last-child {
  border-bottom: none;
}

.status-pill {
  display: inline-flex;
  padding: 0.25rem 0.6rem;
  border-radius: var(--radius-full);
  font-weight: 700;
  font-size: var(--fs-xs);
}
.status-pill.is-pending {
  background: rgba(245, 158, 11, 0.12);
  color: var(--color-warning);
}
.status-pill.is-succeeded {
  background: rgba(16, 185, 129, 0.12);
  color: var(--color-success);
}
.status-pill.is-failed,
.status-pill.is-cancelled {
  background: rgba(239, 68, 68, 0.12);
  color: var(--color-error);
}
.status-pill.is-refunded {
  background: var(--color-bg);
  color: var(--color-text-secondary);
}
</style>
