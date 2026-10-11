<template>
  <div class="owner-page">
    <div class="container">
      <section class="owner-hero">
        <div>
          <p class="owner-kicker">{{ $t('owner.home.kicker') }}</p>
          <h1>{{ $t('owner.home.title') }}</h1>
          <p>{{ $t('owner.home.subtitle') }}</p>
        </div>
        <NuxtLink :to="localePath('/owner/properties/new')" class="btn btn-primary">
          <MaskanIcon name="addHome" mode="light" size="22px" />
          {{ $t('owner.layout.add_property') }}
        </NuxtLink>
      </section>

      <div v-if="hasLoadError && !isLoading" class="load-notice" role="status">
        <span>{{ $t('owner.home.load_error') }}</span>
        <button type="button" class="load-retry" @click="fetchOwnerDashboard">
          {{ $t('common.retry') }}
        </button>
      </div>

      <section class="owner-operations" aria-labelledby="operations-heading">
        <div class="section-heading section-heading--operations">
          <div>
            <p class="section-kicker">{{ $t('owner.home.operations_kicker') }}</p>
            <h2 id="operations-heading">{{ $t('owner.home.operations_title') }}</h2>
          </div>
          <NuxtLink :to="localePath('/owner/bookings')" class="section-link">
            {{ $t('owner.home.view_all_bookings') }}
          </NuxtLink>
        </div>

        <div v-if="isLoading" class="operation-grid">
          <div v-for="i in 4" :key="i" class="operation-card skeleton-block"></div>
        </div>

        <div v-else class="operation-grid">
          <article class="operation-card operation-card--attention">
            <div class="operation-icon"><MaskanIcon name="calendar" size="22px" /></div>
            <p>{{ $t('owner.home.pending_bookings') }}</p>
            <strong>{{ stats.pendingBookings }}</strong>
            <span>{{
              stats.pendingBookings ? $t('owner.home.pending_bookings_hint') : $t('owner.home.no_pending_bookings')
            }}</span>
            <NuxtLink :to="localePath('/owner/bookings')" class="operation-action">
              {{ $t('owner.home.review_bookings') }}
            </NuxtLink>
          </article>

          <article class="operation-card" :class="{ 'operation-card--locked': !stats.advancedAccess }">
            <div class="operation-icon"><MaskanIcon name="wallet" size="22px" /></div>
            <p>{{ $t('owner.home.monthly_booking_value') }}</p>
            <template v-if="stats.advancedAccess">
              <strong class="operation-price">{{
                stats.currentMonthRevenue ? formatPrice(stats.currentMonthRevenue) : '—'
              }}</strong>
              <span>{{ $t('owner.home.monthly_booking_value_hint') }}</span>
            </template>
            <template v-else>
              <strong class="blurred-value">{{ formatPrice(1280) }}</strong>
              <NuxtLink :to="localePath('/owner/subscription')" class="locked-action"
                ><MaskanIcon name="shield" size="16px" /> {{ $t('owner.home.unlock_advanced') }}</NuxtLink
              >
            </template>
          </article>

          <article class="operation-card">
            <div class="operation-icon"><MaskanIcon name="settings" size="22px" /></div>
            <p>{{ $t('owner.home.managed_units') }}</p>
            <strong>{{ stats.managedUnitsCount }}</strong>
            <span v-if="stats.managedUnitsLimit === -1">{{ $t('owner.home.managed_units_unlimited') }}</span>
            <span v-else>{{ $t('owner.home.managed_units_limit', { limit: stats.managedUnitsLimit }) }}</span>
            <NuxtLink :to="localePath('/owner/subscription')" class="operation-action">{{
              $t('owner.home.choose_units')
            }}</NuxtLink>
          </article>

          <article class="operation-card">
            <div class="operation-icon"><MaskanIcon name="check" size="22px" /></div>
            <p>{{ $t('owner.home.confirmed_bookings') }}</p>
            <strong>{{ stats.confirmedBookings }}</strong>
            <span>{{ $t('owner.home.confirmed_bookings_hint') }}</span>
          </article>
        </div>
      </section>

      <section class="owner-insights">
        <article class="insight-panel">
          <div class="section-heading section-heading--panel">
            <div>
              <h2>{{ $t('owner.home.recent_bookings') }}</h2>
              <p>{{ $t('owner.home.recent_bookings_desc') }}</p>
            </div>
            <NuxtLink :to="localePath('/owner/bookings')" class="section-link section-link--compact">
              {{ $t('owner.home.view_all_bookings') }}
            </NuxtLink>
          </div>

          <div v-if="isLoading" class="recent-booking-list">
            <div v-for="i in 3" :key="i" class="recent-booking skeleton-block"></div>
          </div>

          <div v-else-if="recentBookings.length" class="recent-booking-list">
            <NuxtLink
              v-for="booking in recentBookings"
              :key="booking.id"
              :to="localePath('/owner/bookings')"
              class="recent-booking"
            >
              <div class="recent-booking-main">
                <h3>{{ bookingPropertyName(booking) }}</h3>
                <p>{{ formatDate(booking.start_date) }} → {{ formatDate(booking.end_date) }}</p>
              </div>
              <div class="recent-booking-meta">
                <span class="booking-status" :class="`is-${booking.status}`">{{ statusLabel(booking.status) }}</span>
                <strong>{{ formatPrice(Number(booking.total_price) || 0) }}</strong>
              </div>
            </NuxtLink>
          </div>

          <div v-else class="insight-empty">
            <MaskanIcon name="calendar" size="34px" />
            <div>
              <h3>{{ $t('owner.home.no_bookings_title') }}</h3>
              <p>{{ $t('owner.home.no_bookings_desc') }}</p>
            </div>
            <NuxtLink
              :to="localePath(properties.length ? '/owner/manage' : '/owner/properties/new')"
              class="btn btn-secondary btn-sm"
            >
              {{ properties.length ? $t('owner.layout.manage') : $t('owner.home.add_first_property') }}
            </NuxtLink>
          </div>
        </article>

        <article class="insight-panel insight-panel--revenue">
          <div class="section-heading section-heading--panel">
            <div>
              <h2>{{ $t('owner.home.booking_value_chart') }}</h2>
              <p>{{ $t('owner.home.booking_value_chart_desc') }}</p>
            </div>
          </div>

          <div v-if="!stats.advancedAccess" class="revenue-paywall">
            <div class="fake-chart" aria-hidden="true">
              <span v-for="height in [35, 55, 42, 74, 64, 88]" :key="height" :style="{ height: `${height}%` }"></span>
            </div>
            <div class="paywall-message">
              <MaskanIcon name="shield" size="30px" />
              <strong>{{ $t('owner.home.advanced_reports_locked') }}</strong>
              <p>{{ $t('owner.home.advanced_reports_desc') }}</p>
              <NuxtLink :to="localePath('/owner/subscription')" class="btn btn-primary btn-sm">{{
                $t('owner.home.view_management_plans')
              }}</NuxtLink>
            </div>
          </div>
          <RevenueChart v-else-if="hasRevenueData" :data="stats.monthlyRevenueSeries" />
          <div v-else class="insight-empty insight-empty--stacked">
            <MaskanIcon name="wallet" size="34px" />
            <div>
              <h3>{{ $t('owner.home.no_booking_value_title') }}</h3>
              <p>{{ $t('owner.home.no_booking_value_desc') }}</p>
            </div>
          </div>
        </article>
      </section>

      <section class="owner-section">
        <div class="section-heading">
          <div>
            <h2>{{ $t('owner.home.my_properties') }}</h2>
            <p v-if="stats.totalProperties" class="section-summary">
              {{
                $t('owner.home.portfolio_summary', {
                  properties: stats.totalProperties,
                  available: stats.availableUnits,
                  occupied: stats.occupiedUnits,
                })
              }}
            </p>
          </div>
          <NuxtLink :to="localePath('/owner/manage')" class="section-link">{{ $t('owner.layout.manage') }}</NuxtLink>
        </div>

        <div v-if="isLoading" class="owner-grid">
          <div v-for="i in 3" :key="i" class="owner-property skeleton-block"></div>
        </div>

        <div v-else-if="propertiesLoadFailed" class="empty-owner empty-owner--error">
          <MaskanIcon name="building" size="48px" />
          <h3>{{ $t('owner.home.properties_load_error') }}</h3>
          <button type="button" class="btn btn-secondary" @click="fetchOwnerDashboard">{{ $t('common.retry') }}</button>
        </div>

        <div v-else-if="!properties.length" class="empty-owner">
          <MaskanIcon name="building" size="56px" />
          <h3>{{ $t('owner.home.empty_title') }}</h3>
          <p>{{ $t('owner.home.empty_desc') }}</p>
          <NuxtLink :to="localePath('/owner/properties/new')" class="btn btn-primary">
            <MaskanIcon name="addHome" mode="light" size="18px" />
            {{ $t('owner.home.add_first_property') }}
          </NuxtLink>
        </div>

        <div v-else class="owner-grid">
          <NuxtLink
            v-for="property in properties"
            :key="property.id"
            :to="localePath(`/owner/${property.id}`)"
            class="owner-property"
          >
            <img :src="property.image ?? undefined" :alt="propertyName(property)" />
            <div class="owner-property-body">
              <span class="category-pill">{{ categoryLabel(property.category) }}</span>
              <h3>{{ propertyName(property) }}</h3>
              <p>{{ propertyLocation(property) }}</p>
              <div class="unit-row">
                <span>{{ property.availableUnits }} {{ $t('owner.home.available_short') }}</span>
                <span>{{ property.occupiedUnits }} {{ $t('owner.home.occupied_short') }}</span>
              </div>
            </div>
          </NuxtLink>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
interface OwnerProperty {
  id: string
  name?: string | null
  category?: string | null
  city?: string | null
  address?: string | null
  image?: string | null
  availableUnits?: number | null
  occupiedUnits?: number | null
}

interface RecentBooking {
  id: string
  status: string
  total_price?: number | string | null
  start_date?: string | null
  end_date?: string | null
  building?: { name_ar?: string | null } | Array<{ name_ar?: string | null }> | null
}

interface OwnerStats {
  advancedAccess: boolean
  managedUnitsCount: number
  managedUnitsLimit: number
  tierCode: string
  totalProperties: number
  totalUnits: number
  availableUnits: number
  occupiedUnits: number
  confirmedBookings: number
  pendingBookings: number
  currentMonthRevenue: number
  monthlyRevenueSeries: Array<{ month: string; revenue: number }>
  recentBookings: RecentBooking[]
}

definePageMeta({
  layout: 'owner',
  middleware: 'owner',
})

const localePath = useLocalePath()
const { t, locale } = useI18n()
const { getAuthHeaders } = useAuth()
const { formatPrice } = useUtils()

useHead({ title: () => t('owner.home.page_title') })

const properties = ref<OwnerProperty[]>([])
const isLoading = ref(true)
const propertiesLoadFailed = ref(false)
const statsLoadFailed = ref(false)
const stats = ref<OwnerStats>(emptyStats())

const hasLoadError = computed(() => propertiesLoadFailed.value || statsLoadFailed.value)
const recentBookings = computed(() => stats.value.recentBookings.slice(0, 3))
const hasRevenueData = computed(() => stats.value.monthlyRevenueSeries.some((item) => Number(item.revenue) > 0))

onMounted(fetchOwnerDashboard)

function emptyStats(): OwnerStats {
  return {
    advancedAccess: false,
    managedUnitsCount: 0,
    managedUnitsLimit: 3,
    tierCode: 'free',
    totalProperties: 0,
    totalUnits: 0,
    availableUnits: 0,
    occupiedUnits: 0,
    confirmedBookings: 0,
    pendingBookings: 0,
    currentMonthRevenue: 0,
    monthlyRevenueSeries: [],
    recentBookings: [],
  }
}

async function fetchOwnerDashboard() {
  isLoading.value = true
  propertiesLoadFailed.value = false
  statsLoadFailed.value = false

  try {
    const headers = await getAuthHeaders()
    const [propertiesResult, statsResult] = await Promise.allSettled([
      $fetch<any>('/api/owner/properties', { headers }),
      $fetch<any>('/api/owner/stats', { headers }),
    ])

    if (propertiesResult.status === 'fulfilled' && propertiesResult.value.success) {
      properties.value = propertiesResult.value.data?.properties || []
    } else {
      properties.value = []
      propertiesLoadFailed.value = true
    }

    if (statsResult.status === 'fulfilled' && statsResult.value.success) {
      stats.value = normalizeStats(statsResult.value.data)
    } else {
      stats.value = emptyStats()
      statsLoadFailed.value = true
    }
  } catch {
    properties.value = []
    stats.value = emptyStats()
    propertiesLoadFailed.value = true
    statsLoadFailed.value = true
  } finally {
    isLoading.value = false
  }
}

function normalizeStats(data: Partial<OwnerStats> | undefined): OwnerStats {
  const fallback = emptyStats()
  return {
    ...fallback,
    ...data,
    totalProperties: Number(data?.totalProperties) || 0,
    advancedAccess: Boolean(data?.advancedAccess),
    managedUnitsCount: Number(data?.managedUnitsCount) || 0,
    managedUnitsLimit: Number(data?.managedUnitsLimit ?? 3),
    tierCode: String(data?.tierCode || 'free'),
    totalUnits: Number(data?.totalUnits) || 0,
    availableUnits: Number(data?.availableUnits) || 0,
    occupiedUnits: Number(data?.occupiedUnits) || 0,
    confirmedBookings: Number(data?.confirmedBookings) || 0,
    pendingBookings: Number(data?.pendingBookings) || 0,
    currentMonthRevenue: Number(data?.currentMonthRevenue) || 0,
    monthlyRevenueSeries: Array.isArray(data?.monthlyRevenueSeries) ? data.monthlyRevenueSeries : [],
    recentBookings: Array.isArray(data?.recentBookings) ? data.recentBookings : [],
  }
}

function validDisplayValue(value: unknown) {
  const text = String(value ?? '').trim()
  return text && text.replace(/[?؟\uFFFD\s,،.\-–—_]/g, '') ? text : ''
}

function propertyName(property: OwnerProperty) {
  return validDisplayValue(property.name) || t('owner.home.unnamed_property')
}

function propertyLocation(property: OwnerProperty) {
  const parts = [validDisplayValue(property.city), validDisplayValue(property.address)].filter(Boolean)
  return parts.length ? parts.join(' — ') : t('owner.home.location_not_set')
}

function bookingPropertyName(booking: RecentBooking) {
  const building = Array.isArray(booking.building) ? booking.building[0] : booking.building
  return validDisplayValue(building?.name_ar) || t('owner.home.unnamed_property')
}

function categoryLabel(category?: string | null) {
  if (category === 'tourist') return t('owner.category.tourist')
  if (category === 'student') return t('owner.category.student')
  return t('owner.category.residential')
}

function statusLabel(status: string) {
  const key = `booking.status_${status}`
  const label = t(key)
  return label === key ? status : label
}

function formatDate(value?: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(locale.value === 'ar' ? 'ar-JO' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}
</script>

<style scoped>
.owner-page {
  min-height: 100vh;
}

.owner-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-lg);
  margin-bottom: var(--space-xl);
}

.owner-kicker,
.section-kicker {
  color: var(--color-cta);
  font-size: var(--fs-sm);
  font-weight: 800;
  margin-bottom: var(--space-xs);
}

.owner-hero h1 {
  font-size: var(--fs-2xl);
  color: var(--color-text-primary);
  margin-bottom: var(--space-xs);
}

.owner-hero p:not(.owner-kicker) {
  color: var(--color-text-secondary);
  max-width: 620px;
}

.load-notice {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  margin-bottom: var(--space-lg);
  padding: var(--space-sm) var(--space-md);
  border: 1px solid rgba(245, 158, 11, 0.35);
  border-radius: var(--radius-md);
  background: rgba(245, 158, 11, 0.08);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.load-retry {
  color: var(--color-cta);
  font-weight: 800;
  white-space: nowrap;
}

.owner-operations,
.owner-section {
  margin-bottom: var(--space-xl);
}

.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  margin-bottom: var(--space-md);
}

.section-heading--operations {
  align-items: flex-end;
}

.section-heading h2 {
  color: var(--color-text-primary);
  font-size: var(--fs-xl);
  margin: 0;
}

.section-heading--panel h2 {
  font-size: var(--fs-lg);
}

.section-heading--panel p,
.section-summary {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  margin-top: 3px;
}

.section-link {
  color: var(--color-cta);
  font-size: var(--fs-sm);
  font-weight: 800;
  white-space: nowrap;
}

.section-link:hover,
.load-retry:hover {
  text-decoration: underline;
}

.section-link--compact {
  font-size: var(--fs-xs);
}

.operation-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-md);
}

.operation-card,
.insight-panel,
.owner-property,
.empty-owner {
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-card);
}

.operation-card {
  min-height: 198px;
  padding: var(--space-md);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 5px;
}

.operation-card--attention {
  border-color: rgba(245, 158, 11, 0.4);
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.1), var(--color-surface) 48%);
}

.operation-icon {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  margin-bottom: var(--space-xs);
  border-radius: var(--radius-sm);
  background: var(--color-cta-light);
}

.operation-card--attention .operation-icon {
  background: rgba(245, 158, 11, 0.16);
}

.operation-card p {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  margin: 0;
}

.operation-card strong {
  color: var(--color-primary);
  font-size: var(--fs-2xl);
  line-height: 1.1;
}

.operation-card .operation-price {
  font-size: var(--fs-xl);
}

.operation-card > span {
  color: var(--color-text-tertiary);
  font-size: var(--fs-xs);
  line-height: 1.45;
}

.operation-action {
  color: var(--color-cta);
  font-size: var(--fs-xs);
  font-weight: 800;
  margin-top: auto;
}

.owner-insights {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(280px, 0.8fr);
  gap: var(--space-lg);
  margin-bottom: var(--space-xl);
}

.insight-panel {
  padding: var(--space-lg);
}

.recent-booking-list {
  display: grid;
  gap: var(--space-sm);
}

.recent-booking {
  min-height: 66px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  padding: var(--space-sm);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-sm);
  color: var(--color-text-primary);
  transition:
    border-color var(--transition-base),
    background var(--transition-base);
}

.recent-booking:hover {
  border-color: var(--color-cta);
  background: var(--color-cta-light);
  color: var(--color-text-primary);
  text-decoration: none;
}

.recent-booking-main h3 {
  font-size: var(--fs-sm);
  margin: 0 0 3px;
}

.recent-booking-main p {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  margin: 0;
}

.recent-booking-meta {
  display: grid;
  justify-items: end;
  gap: 4px;
}

.recent-booking-meta strong {
  color: var(--color-primary);
  font-size: var(--fs-sm);
  white-space: nowrap;
}

.booking-status {
  padding: 0.2rem 0.55rem;
  border-radius: var(--radius-full);
  color: var(--color-text-secondary);
  background: var(--color-bg);
  font-size: var(--fs-xs);
  font-weight: 800;
  white-space: nowrap;
}

.booking-status.is-pending {
  color: var(--color-warning);
  background: rgba(245, 158, 11, 0.12);
}

.booking-status.is-confirmed {
  color: var(--color-success);
  background: rgba(16, 185, 129, 0.12);
}

.booking-status.is-cancelled {
  color: var(--color-error);
  background: rgba(239, 68, 68, 0.12);
}

.booking-status.is-completed {
  color: var(--color-text-secondary);
  background: var(--color-bg);
}

.operation-card--locked {
  position: relative;
  overflow: hidden;
  border-style: dashed;
}
.blurred-value {
  filter: blur(6px);
  user-select: none;
  opacity: 0.55;
}
.locked-action {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--color-cta);
  font-size: var(--fs-xs);
  font-weight: 800;
}
.revenue-paywall {
  position: relative;
  min-height: 250px;
  overflow: hidden;
  border-radius: var(--radius-md);
  background: var(--color-bg);
}
.fake-chart {
  position: absolute;
  inset: var(--space-lg);
  display: flex;
  align-items: end;
  justify-content: space-around;
  gap: var(--space-sm);
  filter: blur(6px);
  opacity: 0.45;
}
.fake-chart span {
  flex: 1;
  max-width: 46px;
  border-radius: var(--radius-sm) var(--radius-sm) 0 0;
  background: linear-gradient(180deg, var(--color-cta), var(--color-primary));
}
.paywall-message {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  align-content: center;
  gap: var(--space-xs);
  padding: var(--space-lg);
  text-align: center;
  background: color-mix(in srgb, var(--color-surface) 66%, transparent);
  backdrop-filter: blur(2px);
}
.paywall-message strong {
  color: var(--color-text-primary);
}
.paywall-message p {
  max-width: 390px;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.insight-empty {
  min-height: 154px;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: var(--space-md);
  color: var(--color-text-secondary);
}

.insight-empty h3 {
  color: var(--color-text-primary);
  font-size: var(--fs-md);
  margin: 0 0 3px;
}

.insight-empty p {
  font-size: var(--fs-sm);
  margin: 0;
}

.insight-empty--stacked {
  grid-template-columns: 1fr;
  justify-items: center;
  text-align: center;
  padding: var(--space-lg) 0 var(--space-sm);
}

.btn-sm {
  padding: 0.45rem 0.75rem;
  font-size: var(--fs-xs);
}

.owner-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-lg);
}

.owner-property {
  overflow: hidden;
  color: var(--color-text-primary);
  transition:
    box-shadow var(--transition-base),
    transform var(--transition-base);
}

.owner-property:hover {
  box-shadow: var(--shadow-card-hover);
  color: var(--color-text-primary);
  text-decoration: none;
  transform: translateY(-3px);
}

.owner-property img {
  width: 100%;
  height: 170px;
  display: block;
  object-fit: cover;
  background: #eaf1fb;
}

.owner-property-body {
  padding: var(--space-md);
}

.category-pill {
  display: inline-flex;
  padding: 0.2rem 0.6rem;
  margin-bottom: var(--space-xs);
  border-radius: var(--radius-full);
  background: var(--color-cta-light);
  color: var(--color-cta);
  font-size: var(--fs-xs);
  font-weight: 800;
}

.owner-property h3 {
  font-size: var(--fs-md);
  margin-bottom: 2px;
}

.owner-property p {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  margin-bottom: var(--space-sm);
}

.unit-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-weight: 800;
}

.empty-owner {
  min-height: 260px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: var(--space-sm);
  padding: var(--space-xl);
  color: var(--color-text-secondary);
  text-align: center;
}

.empty-owner h3 {
  color: var(--color-text-primary);
}

.empty-owner--error {
  min-height: 190px;
}

.skeleton-block {
  min-height: 140px;
}

@media (max-width: 1060px) {
  .operation-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .owner-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .owner-hero,
  .section-heading--operations {
    align-items: flex-start;
    flex-direction: column;
  }

  .owner-hero .btn {
    width: 100%;
  }

  .section-heading--panel {
    align-items: flex-start;
  }

  .owner-insights,
  .owner-grid {
    grid-template-columns: 1fr;
  }

  .insight-panel {
    padding: var(--space-md);
  }
}

@media (max-width: 480px) {
  .operation-grid {
    grid-template-columns: 1fr;
  }

  .operation-card {
    min-height: 166px;
  }

  .load-notice,
  .recent-booking,
  .insight-empty:not(.insight-empty--stacked) {
    align-items: flex-start;
    flex-direction: column;
  }

  .recent-booking-meta {
    justify-items: start;
  }

  .insight-empty:not(.insight-empty--stacked) {
    display: flex;
  }
}
</style>
