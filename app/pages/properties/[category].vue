<template>
  <div class="section-page">
    <div class="container">
      <h1 class="page-title" id="section-title">{{ $t(`categories.${category}`) }}</h1>

      <!-- Quick Filters -->
      <div class="quick-filters" id="quick-filters">
        <button class="filter-chip" :class="{ active: sortBy === 'recommended' }" :aria-pressed="sortBy === 'recommended'" @click="sortBy = 'recommended'">
          <MaskanIcon name="review" size="18px" />
          {{ $t('property.recommended') }}
        </button>
        <button class="filter-chip" :class="{ active: sortBy === 'price_low' }" :aria-pressed="sortBy === 'price_low'" @click="sortBy = 'price_low'">
          <MaskanIcon name="wallet" size="18px" />
          {{ $t('property.lowest_price') }}
        </button>
        <button class="filter-chip" :class="{ active: sortBy === 'price_high' }" :aria-pressed="sortBy === 'price_high'" @click="sortBy = 'price_high'">
          <MaskanIcon name="stats" size="18px" />
          {{ $t('property.highest_price') }}
        </button>
        <button class="filter-chip" :class="{ active: sortBy === 'rating' }" :aria-pressed="sortBy === 'rating'" @click="sortBy = 'rating'">
          <MaskanIcon name="review" size="18px" />
          {{ $t('property.top_rated') }}
        </button>
        <button class="filter-btn" @click="showAdvancedFilter = true" id="advanced-filter-btn">
          <MaskanIcon name="filter" mode="dark" size="18px" />
          {{ $t('property.filters') }}
        </button>
      </div>

      <div v-if="usingFallback" class="state-banner state-banner--info">
        {{ $t('property.fallback_notice') }}
      </div>

      <div v-if="error" class="state-banner state-banner--error">
        <span>{{ error }}</span>
        <button class="state-banner__action" type="button" @click="loadProperties">
          {{ $t('common.retry') }}
        </button>
      </div>

      <div v-if="isLoading" class="property-grid" aria-busy="true">
        <div v-for="i in 8" :key="i" class="property-card skeleton-card">
          <div class="skeleton skeleton-card__image"></div>
          <div class="skeleton-card__body">
            <div class="skeleton skeleton-line skeleton-line--wide"></div>
            <div class="skeleton skeleton-line"></div>
            <div class="skeleton skeleton-line skeleton-line--short"></div>
          </div>
        </div>
      </div>

      <!-- Properties Grid -->
      <div v-if="!isLoading && displayProperties.length" class="property-grid">
        <PropertyCard
          v-for="prop in displayProperties"
          :key="prop.id"
          :property="prop"
          @toggle-favorite="handleFavorite"
        />
      </div>

      <div v-else-if="!isLoading && !error" class="empty-state">
        <div class="empty-icon">
          <MaskanIcon name="home" size="64px" />
        </div>
        <h2 class="empty-title">{{ $t('property.no_results') }}</h2>
      </div>

      <div v-if="canLoadMore" class="load-more-row">
        <button class="btn btn-secondary" type="button" :disabled="isLoadingMore" @click="loadMore">
          {{ isLoadingMore ? $t('common.loading') : $t('common.load_more') }}
        </button>
      </div>
    </div>

    <!-- Advanced Filter Modal -->
    <Teleport to="body">
        <div v-if="showAdvancedFilter" class="modal-overlay" @click.self="showAdvancedFilter = false">
          <div class="modal-content filter-modal" role="dialog" aria-modal="true" :aria-label="$t('property.filters')">
          <button class="modal-close" type="button" :aria-label="$t('common.close')" @click="showAdvancedFilter = false">✕</button>
          <h2 class="modal-title">{{ $t('property.filters') }}</h2>

          <div class="form-group">
            <label class="form-label">{{ $t('property.price') }} ({{ $t('common.currency_jod') }})</label>
            <div class="price-range">
              <input type="number" v-model="filters.minPrice" class="form-input" :placeholder="$t('common.min')" dir="ltr" />
              <span class="range-sep">—</span>
              <input type="number" v-model="filters.maxPrice" class="form-input" :placeholder="$t('common.max')" dir="ltr" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">{{ $t('property.location') }}</label>
            <select v-model="filters.city" class="form-input">
              <option value="">{{ $t('property.all') }}</option>
              <option value="Amman">{{ $t('cities.amman') }}</option>
              <option value="Irbid">{{ $t('cities.irbid') }}</option>
              <option value="Aqaba">{{ $t('cities.aqaba') }}</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">{{ $t('booking.rental_type') }}</label>
            <select v-model="filters.rentalType" class="form-input">
              <option value="">{{ $t('property.all') }}</option>
              <option value="daily">{{ $t('booking.rental_daily') }}</option>
              <option value="weekly">{{ $t('booking.rental_weekly') }}</option>
              <option value="monthly">{{ $t('booking.rental_monthly') }}</option>
              <option value="yearly">{{ $t('booking.rental_yearly') }}</option>
            </select>
          </div>

          <div class="filter-actions">
            <button class="btn btn-ghost" @click="resetFilters">{{ $t('property.reset') }}</button>
            <button class="btn btn-primary" @click="applyFilters">{{ $t('property.apply') }}</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import type { Property, PropertyCategory, RentalType } from '~/types'
import { getDemoProperties } from '~/utils/demoProperties'

definePageMeta({
  layout: 'default',
})

const route = useRoute()
const { locale, t } = useI18n()
const {
  properties,
  isLoading,
  isLoadingMore,
  error,
  usingFallback,
  hasLoaded,
  pagination,
  fetchProperties,
  loadMore,
  toggleFavorite,
} = useProperties()

const category = computed(() => {
  const path = route.path
  if (path.includes('tourist')) return 'tourist'
  if (path.includes('student')) return 'student'
  return 'residential'
})

useHead({ title: () => `${t(`categories.${category.value}`)} — ${t('app.name')}` })

const sortBy = ref('recommended')
const showAdvancedFilter = ref(false)
const filters = reactive({
  minPrice: null as number | null,
  maxPrice: null as number | null,
  city: String(route.query.city || ''),
  rentalType: String(route.query.rentalType || '') as RentalType | '',
})

const displayProperties = computed(() => {
  const source = properties.value.length
    ? [...properties.value]
    : import.meta.dev && hasLoaded.value && !error.value
      ? getDemoProperties(category.value as PropertyCategory)
      : []

  const filtered = source.filter((property) => {
    if (filters.minPrice && property.price < filters.minPrice) return false
    if (filters.maxPrice && property.price > filters.maxPrice) return false
    if (filters.rentalType && !property.rentalTypes?.includes(filters.rentalType)) return false
    if (filters.city) {
      const city = property.location.city || ''
      if (!city.includes(filters.city)) return false
    }
    return true
  })

  return sortProperties(filtered)
})

async function loadProperties() {
  pagination.value.page = 1
  await fetchProperties({
    category: category.value as PropertyCategory,
    city: filters.city || undefined,
    rentalType: filters.rentalType || undefined,
    minPrice: filters.minPrice || undefined,
    maxPrice: filters.maxPrice || undefined,
  })
}

function sortProperties(source: Property[]) {
  if (sortBy.value === 'price_low') return [...source].sort((a, b) => a.price - b.price)
  if (sortBy.value === 'price_high') return [...source].sort((a, b) => b.price - a.price)
  if (sortBy.value === 'rating') return [...source].sort((a, b) => (b.rating || 0) - (a.rating || 0))
  return [...source].sort((a, b) => Number(b.boosted) - Number(a.boosted) || (b.rating || 0) - (a.rating || 0))
}

const resetFilters = () => {
  filters.minPrice = null
  filters.maxPrice = null
  filters.city = ''
  filters.rentalType = ''
  loadProperties()
}

const applyFilters = () => {
  showAdvancedFilter.value = false
  loadProperties()
}

const canLoadMore = computed(() =>
  !isLoading.value &&
  !error.value &&
  pagination.value.page < pagination.value.totalPages
)

async function handleFavorite(property: Property) {
  const saved = await toggleFavorite(property.id, property.saved)
  if (saved !== null) {
    property.saved = saved
  }
}

onMounted(loadProperties)
watch(category, loadProperties)
</script>

<style scoped>
.section-page { min-height: 100vh; background: var(--color-bg); }
.page-title { font-size: var(--fs-2xl); font-weight: 800; color: var(--color-text-primary); margin-bottom: var(--space-lg); }

.quick-filters {
  display: flex; flex-wrap: wrap; gap: var(--space-sm); margin-bottom: var(--space-xl);
  align-items: center;
}

.filter-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  padding: 0.5rem 1rem; border-radius: var(--radius-full);
  background: var(--color-surface); border: 1.5px solid var(--color-border);
  color: var(--color-text-secondary); font-size: var(--fs-sm); font-weight: 500;
  transition: all var(--transition-fast); cursor: pointer;
}
.filter-chip:hover { border-color: var(--color-primary); color: var(--color-primary); }
.filter-chip.active { background: var(--color-primary); color: #fff; border-color: var(--color-primary); }

.filter-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  padding: 0.5rem 1.25rem; border-radius: var(--radius-full);
  background: var(--color-cta); color: #fff; font-weight: 600; font-size: var(--fs-sm);
  cursor: pointer; transition: all var(--transition-fast); border: none;
}
.filter-btn:hover { background: var(--color-cta-hover); }

.empty-state { display: flex; flex-direction: column; align-items: center; padding: var(--space-3xl); text-align: center; }
.empty-icon { font-size: 4rem; margin-bottom: var(--space-lg); opacity: 0.5; }
.empty-title { font-size: var(--fs-xl); font-weight: 700; color: var(--color-text-secondary); }

.modal-title { font-size: var(--fs-xl); font-weight: 700; text-align: center; margin-bottom: var(--space-xl); color: var(--color-text-primary); }
.filter-modal { max-width: 500px; }
.price-range { display: flex; align-items: center; gap: var(--space-sm); }
.range-sep { color: var(--color-text-tertiary); }
.filter-actions { display: flex; gap: var(--space-md); margin-top: var(--space-xl); }
.filter-actions .btn { flex: 1; }

.state-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  margin-bottom: var(--space-lg);
  padding: var(--space-md);
  border-radius: var(--radius-md);
  font-size: var(--fs-sm);
}
.state-banner--info { background: var(--color-cta-light); color: var(--color-cta); }
.state-banner--error { background: rgba(239, 68, 68, 0.12); color: var(--color-error); }
.state-banner__action { color: inherit; background: transparent; font-weight: 800; text-decoration: underline; }
.skeleton-card { cursor: default; }
.skeleton-card:hover { transform: none; }
.skeleton-card__image { height: 200px; border-radius: 0; }
.skeleton-card__body { display: grid; gap: var(--space-sm); padding: var(--space-md); }
.skeleton-line { height: 14px; }
.skeleton-line--wide { width: 80%; }
.skeleton-line--short { width: 45%; }
.load-more-row { display: flex; justify-content: center; margin-top: var(--space-xl); }

@media (max-width: 600px) {
  .quick-filters {
    flex-wrap: nowrap;
    margin-inline: calc(var(--space-md) * -1);
    overflow-x: auto;
    padding-inline: var(--space-md);
  }

  .filter-chip,
  .filter-btn {
    flex: 0 0 auto;
  }

  .modal-overlay {
    align-items: flex-end;
    padding: 0;
  }

  .filter-modal {
    border-radius: var(--radius-xl) var(--radius-xl) 0 0;
    max-height: 90vh;
    overflow-y: auto;
  }

  .price-range,
  .filter-actions,
  .state-banner {
    align-items: stretch;
    flex-direction: column;
  }

  .load-more-row .btn {
    width: 100%;
  }
}
</style>
