<template>
  <div class="dashboard-page">
    <div class="container-md">
      <header class="page-head">
        <p class="owner-kicker">{{ $t('owner.stats.kicker') }}</p>
        <h1>{{ $t('owner.stats.title') }}</h1>
      </header>

      <div v-if="isLoading" class="empty-state">
        <p>{{ $t('common.loading') }}</p>
      </div>

      <div v-else>
        <div class="stats-grid">
          <article class="stat-card">
            <span class="stat-label">{{ $t('owner.stats.total_properties') }}</span>
            <strong class="stat-value">{{ stats.totalProperties }}</strong>
          </article>
          <article class="stat-card">
            <span class="stat-label">{{ $t('owner.stats.units_total') }}</span>
            <strong class="stat-value">{{ stats.totalUnits }}</strong>
            <small
              >{{ $t('owner.stats.available_n', { n: stats.availableUnits }) }} ·
              {{ $t('owner.stats.occupied_n', { n: stats.occupiedUnits }) }}</small
            >
          </article>
          <article class="stat-card">
            <span class="stat-label">{{ $t('owner.stats.confirmed_bookings') }}</span>
            <strong class="stat-value">{{ stats.confirmedBookings }}</strong>
            <small>{{ $t('owner.stats.pending_n', { n: stats.pendingBookings }) }}</small>
          </article>
          <article class="stat-card">
            <span class="stat-label">{{ $t('owner.stats.total_revenue') }}</span>
            <strong class="stat-value">{{ formatPrice(stats.totalRevenue) }}</strong>
            <small v-if="stats.avgRating">★ {{ stats.avgRating }}</small>
          </article>
        </div>

        <section class="dashboard-section">
          <h2>{{ $t('owner.stats.revenue_chart') }}</h2>
          <RevenueChart :data="stats.monthlyRevenueSeries || []" />
        </section>

        <section class="dashboard-section">
          <h2>{{ $t('owner.stats.recent_bookings') }}</h2>
          <ul v-if="stats.recentBookings?.length" class="recent-list">
            <li v-for="b in stats.recentBookings" :key="b.id" class="recent-item">
              <div>
                <strong>{{ b.building?.name_ar }}</strong>
                <small>{{ formatDate(b.start_date) }} → {{ formatDate(b.end_date) }}</small>
              </div>
              <div class="recent-end">
                <span class="status-pill" :class="`is-${b.status}`">{{ $t(`booking.status_${b.status}`) }}</span>
                <strong>{{ formatPrice(Number(b.total_price)) }}</strong>
              </div>
            </li>
          </ul>
          <p v-else class="empty-text">{{ $t('owner.stats.no_recent') }}</p>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'owner', middleware: 'owner' })

const { t } = useI18n()
const { formatPrice, formatDate } = useUtils()
const { getAuthHeaders } = useAuth()

useHead({ title: () => `${t('owner.stats.title')} — ${t('app.name')}` })

const isLoading = ref(false)
const stats = ref<any>({})

async function load() {
  isLoading.value = true
  try {
    const response = await $fetch<any>('/api/owner/stats', {
      headers: await getAuthHeaders(),
    })
    if (response.success) stats.value = response.data
  } finally {
    isLoading.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.dashboard-page {
  min-height: 100vh;
  background: var(--color-bg);
  padding: var(--space-xl) 0;
}
.page-head {
  margin-bottom: var(--space-lg);
}
.owner-kicker {
  color: var(--color-cta);
  font-size: var(--fs-sm);
  font-weight: 800;
}
.page-head h1 {
  font-size: var(--fs-2xl);
  margin: 0;
  color: var(--color-text-primary);
}

.empty-state {
  text-align: center;
  padding: var(--space-2xl) 0;
  color: var(--color-text-secondary);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: var(--space-md);
  margin-bottom: var(--space-xl);
}

.stat-card {
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  padding: var(--space-md);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-label {
  color: var(--color-text-tertiary);
  font-size: var(--fs-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.stat-value {
  color: var(--color-text-primary);
  font-size: var(--fs-2xl);
}
.stat-card small {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}

.dashboard-section {
  margin-top: var(--space-xl);
}
.dashboard-section h2 {
  font-size: var(--fs-lg);
  color: var(--color-text-primary);
  margin-bottom: var(--space-md);
}

.recent-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}
.recent-item {
  display: flex;
  justify-content: space-between;
  gap: var(--space-md);
  background: var(--color-surface);
  padding: var(--space-md);
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border-light);
}
.recent-item strong {
  color: var(--color-text-primary);
  display: block;
}
.recent-item small {
  color: var(--color-text-tertiary);
  font-size: var(--fs-xs);
}
.recent-end {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

.status-pill {
  font-size: var(--fs-xs);
  font-weight: 700;
  padding: 0.2rem 0.6rem;
  border-radius: var(--radius-full);
}
.status-pill.is-pending {
  background: rgba(245, 158, 11, 0.12);
  color: var(--color-warning);
}
.status-pill.is-confirmed {
  background: rgba(16, 185, 129, 0.12);
  color: var(--color-success);
}
.status-pill.is-cancelled {
  background: rgba(239, 68, 68, 0.12);
  color: var(--color-error);
}
.status-pill.is-completed {
  background: var(--color-bg);
  color: var(--color-text-secondary);
}

.empty-text {
  color: var(--color-text-tertiary);
}
</style>
