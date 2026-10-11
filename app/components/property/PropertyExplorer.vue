<template>
  <section class="property-explorer" aria-labelledby="explorer-title">
    <header class="explorer-hero">
      <div class="explorer-heading">
        <p class="explorer-kicker">{{ $t('explore.kicker') }}</p>
        <h1 id="explorer-title">{{ pageTitle }}</h1>
        <p>{{ pageSubtitle }}</p>
      </div>

      <form class="explorer-search" role="search" @submit.prevent="submitSearch">
        <label class="sr-only" for="explorer-search-input">{{ $t('explore.search_label') }}</label>
        <MaskanIcon name="search" size="20px" />
        <input
          id="explorer-search-input"
          v-model.trim="searchDraft"
          type="search"
          inputmode="search"
          autocomplete="off"
          :placeholder="$t('explore.search_placeholder')"
        />
        <button type="submit" class="btn btn-primary">{{ $t('explore.search_action') }}</button>
      </form>
    </header>

    <nav class="category-tabs" :aria-label="$t('explore.category_tabs')">
      <button
        v-for="option in explorerCategoryOptions"
        :key="option.value"
        type="button"
        class="category-tab"
        :class="{ active: active.category === option.value }"
        :aria-current="active.category === option.value ? 'page' : undefined"
        @click="selectCategory(option.value)"
      >
        <MaskanIcon :name="option.icon" size="18px" />
        {{ $t(option.label) }}
      </button>
    </nav>

    <div class="results-toolbar">
      <p class="results-count" aria-live="polite" aria-atomic="true">
        <template v-if="isLoading">
          {{ $t('explore.loading_results') }}
        </template>
        <template v-else>
          <strong
            ><bdi>{{ formattedTotal }}</bdi></strong
          >
          {{ $t('explore.results_count', { count: pagination.total }) }}
        </template>
      </p>

      <div class="toolbar-actions">
        <div class="view-switcher" :aria-label="$t('explore.view_mode')">
          <button type="button" class="view-button active" aria-pressed="true">
            <MaskanIcon name="home" size="17px" />
            <span>{{ $t('explore.list_view') }}</span>
          </button>
          <button type="button" class="view-button" disabled :title="$t('explore.map_soon')">
            <MaskanIcon name="map" size="17px" />
            <span>{{ $t('explore.map_view') }}</span>
          </button>
        </div>

        <label class="sort-control">
          <span>{{ $t('explore.sort_label') }}</span>
          <select :value="active.sort" @change="changeSort">
            <option v-for="option in sortOptions" :key="option.value" :value="option.value">
              {{ $t(option.label) }}
            </option>
          </select>
        </label>

        <button
          ref="filterTrigger"
          type="button"
          class="filter-trigger"
          aria-controls="explorer-filter-sheet"
          :aria-expanded="showFilters"
          @click="openFilters"
        >
          <MaskanIcon name="filter" mode="dark" size="18px" />
          {{ $t('property.filters') }}
          <span v-if="filterCount" class="filter-count"
            ><bdi>{{ filterCount }}</bdi></span
          >
        </button>
      </div>
    </div>

    <div v-if="activeFilterChips.length" class="active-filters" :aria-label="$t('explore.active_filters')">
      <button
        v-for="chip in activeFilterChips"
        :key="chip.key"
        type="button"
        class="active-filter-chip"
        :aria-label="$t('explore.remove_filter', { filter: chip.label })"
        @click="removeFilter(chip.key, chip.value)"
      >
        <span>{{ chip.label }}</span>
        <span aria-hidden="true">×</span>
      </button>
      <button type="button" class="clear-filters" @click="clearFilters">
        {{ $t('explore.clear_all') }}
      </button>
    </div>

    <div v-if="usingFallback" class="state-banner state-banner--info" role="status">
      <MaskanIcon name="shield" size="20px" />
      <span>{{ $t('property.fallback_notice') }}</span>
    </div>

    <div v-if="error" class="state-banner state-banner--error" role="alert">
      <span>{{ error }}</span>
      <button class="state-banner__action" type="button" @click="loadProperties">
        {{ $t('common.retry') }}
      </button>
    </div>

    <div
      v-if="isLoading"
      class="property-grid explorer-grid"
      aria-busy="true"
      :aria-label="$t('explore.loading_results')"
    >
      <div v-for="i in 6" :key="i" class="property-card skeleton-card" aria-hidden="true">
        <div class="skeleton skeleton-card__image"></div>
        <div class="skeleton-card__body">
          <div class="skeleton skeleton-line skeleton-line--wide"></div>
          <div class="skeleton skeleton-line"></div>
          <div class="skeleton skeleton-line skeleton-line--short"></div>
        </div>
      </div>
    </div>

    <div v-else-if="properties.length" class="property-grid explorer-grid">
      <PropertyCard
        v-for="property in properties"
        :key="property.id"
        :property="property"
        @toggle-favorite="handleFavorite"
      />
    </div>

    <div v-else-if="!error" class="empty-state" role="status">
      <span class="empty-state__icon"><MaskanIcon name="search" size="52px" /></span>
      <h2>{{ $t('explore.empty_title') }}</h2>
      <p>{{ emptyDescription }}</p>
      <div class="empty-state__actions">
        <button v-if="activeFilterChips.length" type="button" class="btn btn-primary" @click="clearFilters">
          {{ $t('explore.clear_filters_action') }}
        </button>
        <button type="button" class="btn btn-secondary" @click="selectCategory('all')">
          {{ $t('explore.browse_all') }}
        </button>
      </div>
    </div>

    <nav v-if="!isLoading && pagination.totalPages > 1" class="pagination" :aria-label="$t('explore.pagination_label')">
      <button type="button" class="pagination-button" :disabled="active.page <= 1" @click="goToPage(active.page - 1)">
        {{ $t('explore.previous_page') }}
      </button>
      <span class="pagination-status">
        {{ $t('explore.page_status', { page: formattedPage, total: formattedTotalPages }) }}
      </span>
      <button
        type="button"
        class="pagination-button"
        :disabled="active.page >= pagination.totalPages"
        @click="goToPage(active.page + 1)"
      >
        {{ $t('explore.next_page') }}
      </button>
    </nav>

    <ExplorerFilterSheet :open="showFilters" :state="active" @close="closeFilters()" @apply="applyFilters" />
  </section>
</template>

<script setup lang="ts">
import type { Property, RentalType } from '~/types'
import type { PropertySearchFilters, PropertySort } from '~/composables/useProperties'
import { PROPERTY_CITY_OPTIONS, normalizeCityName } from '~~/shared/cities'
import { parseLocalizedNumber } from '~~/shared/numericInput'
import {
  cloneExplorerState,
  explorerCategoryOptions,
  rentalTypesForCategory,
  type ExplorerCategory,
  type ExplorerState,
} from '~/utils/explorer'

type FilterKey = 'search' | 'city' | 'rentalType' | 'minPrice' | 'maxPrice' | 'bedrooms' | 'amenities'

const props = withDefaults(
  defineProps<{
    initialCategory?: ExplorerCategory
  }>(),
  {
    initialCategory: 'all',
  },
)

const route = useRoute()
const router = useRouter()
const localePath = useLocalePath()
const { locale, t } = useI18n()
const { properties, isLoading, error, usingFallback, pagination, fetchProperties, toggleFavorite } = useProperties()

const sortOptions: Array<{ value: PropertySort; label: string }> = [
  { value: 'recommended', label: 'property.recommended' },
  { value: 'newest', label: 'explore.sort_newest' },
  { value: 'price_low', label: 'property.lowest_price' },
  { value: 'price_high', label: 'property.highest_price' },
  { value: 'rating', label: 'property.top_rated' },
]

const active = reactive<ExplorerState>(readStateFromRoute())
const searchDraft = ref(active.search)
const showFilters = ref(false)
const filterTrigger = ref<HTMLButtonElement | null>(null)
let pageReady = false

const pageTitle = computed(() =>
  active.category === 'all'
    ? t('explore.title')
    : t('explore.category_title', { category: t(`categories.${active.category}`) }),
)

const pageSubtitle = computed(() => t(`explore.category_help.${active.category}`))
const emptyDescription = computed(() =>
  activeFilterChips.value.length ? t('explore.empty_filtered_desc') : t('explore.empty_default_desc'),
)

const formattedTotal = computed(() => formatNumber(pagination.value.total))
const formattedPage = computed(() => formatNumber(active.page))
const formattedTotalPages = computed(() => formatNumber(pagination.value.totalPages))

const filterCount = computed(() => activeFilterChips.value.length)

const activeFilterChips = computed<Array<{ key: FilterKey; value?: string; label: string }>>(() => {
  const chips: Array<{ key: FilterKey; value?: string; label: string }> = []
  if (active.search) chips.push({ key: 'search', label: t('explore.search_chip', { query: active.search }) })
  if (active.city) chips.push({ key: 'city', label: localizedCity(active.city) })
  if (active.rentalType) chips.push({ key: 'rentalType', label: t(`booking.rental_${active.rentalType}`) })
  if (active.minPrice) chips.push({ key: 'minPrice', label: t('explore.min_price_chip', { price: active.minPrice }) })
  if (active.maxPrice) chips.push({ key: 'maxPrice', label: t('explore.max_price_chip', { price: active.maxPrice }) })
  if (active.bedrooms) chips.push({ key: 'bedrooms', label: t('explore.bedrooms_chip', { count: active.bedrooms }) })
  active.amenities.forEach((amenity) => {
    chips.push({ key: 'amenities', value: amenity, label: t(`explore.amenity_${amenity}`) })
  })
  return chips
})

useHead({
  title: () => `${pageTitle.value} — ${t('app.name')}`,
})

onMounted(async () => {
  pageReady = true
  await syncFromRoute(true)
})

watch(
  () => [route.fullPath, props.initialCategory],
  async () => {
    if (!pageReady) return
    await syncFromRoute(false)
  },
)

onBeforeRouteLeave(() => {
  if (!import.meta.client) return
  sessionStorage.setItem(scrollStorageKey(route.fullPath), String(window.scrollY))
})

function queryText(value: unknown): string {
  return Array.isArray(value) ? String(value[0] || '') : String(value || '')
}

function validCategory(value: unknown): ExplorerCategory {
  const routeCategory = queryText(route.params.category)
  if (routeCategory === 'tourist' || routeCategory === 'student' || routeCategory === 'residential') {
    return routeCategory
  }
  const requested = queryText(value)
  if (requested === 'tourist' || requested === 'student' || requested === 'residential' || requested === 'all') {
    return requested
  }
  return props.initialCategory
}

function validSort(value: unknown): PropertySort {
  const requested = queryText(value) as PropertySort
  return sortOptions.some((option) => option.value === requested) ? requested : 'recommended'
}

function readStateFromRoute(): ExplorerState {
  const requestedPage = Number.parseInt(queryText(route.query.page), 10)
  const amenities = queryText(route.query.amenities)
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean)

  return {
    category: validCategory(route.query.category),
    search: queryText(route.query.search || route.query.q).trim(),
    city: queryText(route.query.city).trim(),
    rentalType: queryText(route.query.rentalType) as RentalType | '',
    minPrice: queryText(route.query.minPrice),
    maxPrice: queryText(route.query.maxPrice),
    bedrooms: queryText(route.query.bedrooms),
    amenities: [...new Set(amenities)],
    sort: validSort(route.query.sort),
    page: Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1,
  }
}

async function syncFromRoute(restoreScroll: boolean) {
  const next = readStateFromRoute()
  Object.assign(active, next)
  searchDraft.value = next.search
  pagination.value.page = next.page
  closeFilters(false)
  await loadProperties()

  if (restoreScroll && import.meta.client) {
    const savedPosition = Number(sessionStorage.getItem(scrollStorageKey(route.fullPath)))
    if (Number.isFinite(savedPosition) && savedPosition > 0) {
      await nextTick()
      requestAnimationFrame(() => window.scrollTo({ top: savedPosition, behavior: 'auto' }))
    }
  }
}

async function loadProperties() {
  const filters: PropertySearchFilters = {
    category: active.category === 'all' ? undefined : active.category,
    city: active.city || undefined,
    rentalType: active.rentalType || undefined,
    minPrice: parseLocalizedNumber(active.minPrice, { min: 0 }) ?? undefined,
    maxPrice: parseLocalizedNumber(active.maxPrice, { min: 0 }) ?? undefined,
    bedrooms: parseLocalizedNumber(active.bedrooms, { min: 1 }) ?? undefined,
    amenities: active.amenities.length ? active.amenities : undefined,
    search: active.search || undefined,
    sort: active.sort,
  }
  await fetchProperties(filters)

  if (active.page > 1 && pagination.value.totalPages > 0 && active.page > pagination.value.totalPages) {
    await commitState({ page: pagination.value.totalPages }, { replace: true, scroll: false })
  }
}

function buildQuery(state: ExplorerState): Record<string, string> {
  return {
    category: state.category,
    ...(state.search ? { search: state.search } : {}),
    ...(state.city ? { city: state.city } : {}),
    ...(state.rentalType ? { rentalType: state.rentalType } : {}),
    ...(state.minPrice ? { minPrice: state.minPrice } : {}),
    ...(state.maxPrice ? { maxPrice: state.maxPrice } : {}),
    ...(state.bedrooms ? { bedrooms: state.bedrooms } : {}),
    ...(state.amenities.length ? { amenities: state.amenities.join(',') } : {}),
    sort: state.sort,
    ...(state.page > 1 ? { page: String(state.page) } : {}),
  }
}

async function commitState(changes: Partial<ExplorerState>, options: { replace?: boolean; scroll?: boolean } = {}) {
  const next: ExplorerState = {
    ...cloneExplorerState(active),
    ...changes,
    amenities: changes.amenities ? [...changes.amenities] : [...active.amenities],
  }
  const target = {
    path: localePath('/explore'),
    query: buildQuery(next),
  }
  if (options.scroll !== false && import.meta.client) window.scrollTo({ top: 0, behavior: 'smooth' })
  await (options.replace ? router.replace(target) : router.push(target))
}

function submitSearch() {
  void commitState({ search: searchDraft.value.trim(), page: 1 })
}

function selectCategory(category: ExplorerCategory) {
  const allowedRentalTypes: string[] = rentalTypesForCategory(category)
  void commitState({
    category,
    rentalType: allowedRentalTypes.includes(active.rentalType) ? active.rentalType : '',
    bedrooms: category === 'student' ? '' : active.bedrooms,
    page: 1,
  })
}

function changeSort(event: Event) {
  void commitState({ sort: (event.target as HTMLSelectElement).value as PropertySort, page: 1 })
}

function goToPage(page: number) {
  if (page < 1 || page > pagination.value.totalPages || page === active.page) return
  void commitState({ page })
}

function removeFilter(key: FilterKey, value?: string) {
  if (key === 'amenities') {
    void commitState({ amenities: active.amenities.filter((amenity) => amenity !== value), page: 1 })
    return
  }
  void commitState({ [key]: '', page: 1 } as Partial<ExplorerState>)
}

function clearFilters() {
  searchDraft.value = ''
  void commitState({
    search: '',
    city: '',
    rentalType: '',
    minPrice: '',
    maxPrice: '',
    bedrooms: '',
    amenities: [],
    sort: 'recommended',
    page: 1,
  })
}

function openFilters() {
  showFilters.value = true
}

function closeFilters(restoreFocus = true) {
  if (!showFilters.value) return
  showFilters.value = false
  if (restoreFocus) nextTick(() => filterTrigger.value?.focus())
}

function applyFilters(next: ExplorerState) {
  closeFilters(false)
  void commitState({ ...next, page: 1 })
}

async function handleFavorite(property: Property) {
  const saved = await toggleFavorite(property.id, property.saved)
  if (saved !== null) property.saved = saved
}

function localizedCity(city: string): string {
  const key = normalizeCityName(city)
  const option = PROPERTY_CITY_OPTIONS.find((item) => item.key === key)
  return option ? t(`cities.${option.key}`) : city
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat(locale.value === 'ar' ? 'ar-JO' : 'en-JO').format(value)
}

function scrollStorageKey(fullPath: string): string {
  return `maskan:explore-scroll:${fullPath}`
}
</script>

<style scoped>
.property-explorer {
  min-height: 70vh;
}

.explorer-hero {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(420px, 1.1fr);
  align-items: end;
  gap: clamp(1.25rem, 4vw, 3.5rem);
  margin-bottom: var(--space-lg);
  padding: clamp(1.25rem, 3vw, 2.25rem);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  background: radial-gradient(circle at 8% 0%, rgba(255, 107, 53, 0.13), transparent 35%), var(--color-surface);
}

.explorer-kicker {
  margin: 0 0 0.25rem;
  color: var(--color-cta);
  font-size: var(--fs-xs);
  font-weight: 800;
}

.explorer-heading h1 {
  margin: 0;
  color: var(--color-text-primary);
  font-size: clamp(1.65rem, 3vw, 2.35rem);
}

.explorer-heading > p:last-child {
  max-width: 660px;
  margin: 0.45rem 0 0;
  color: var(--color-text-secondary);
  line-height: 1.75;
}

.explorer-search {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-sm);
  min-height: 58px;
  padding: 0.4rem 0.45rem 0.4rem 0.75rem;
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-bg);
}

.explorer-search:focus-within {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(31, 76, 130, 0.12);
}

.explorer-search input {
  width: 100%;
  min-width: 0;
  border: 0;
  outline: 0;
  color: var(--color-text-primary);
  background: transparent;
  font: inherit;
}

.category-tabs {
  display: flex;
  gap: var(--space-sm);
  margin-bottom: var(--space-md);
  overflow-x: auto;
  padding: 0.15rem 0 0.45rem;
  scrollbar-width: thin;
}

.category-tab {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 0.4rem;
  min-height: 42px;
  padding: 0.5rem 0.9rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  color: var(--color-text-secondary);
  background: var(--color-surface);
  font-weight: 700;
}

.category-tab:hover,
.category-tab.active {
  border-color: var(--color-primary);
  color: var(--color-primary);
  background: rgba(31, 76, 130, 0.08);
}

.category-tab:focus-visible,
.filter-trigger:focus-visible,
.view-button:focus-visible,
.active-filter-chip:focus-visible,
.clear-filters:focus-visible,
.pagination-button:focus-visible {
  outline: 3px solid var(--color-cta);
  outline-offset: 2px;
}

.results-toolbar {
  position: relative;
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  margin-bottom: var(--space-md);
  padding: 0.75rem 0;
  border-block: 1px solid var(--color-border-light);
  background: var(--color-bg);
}

.results-count {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.results-count strong {
  color: var(--color-text-primary);
  font-size: var(--fs-base);
}

.toolbar-actions,
.view-switcher,
.sort-control,
.filter-trigger {
  display: flex;
  align-items: center;
}

.toolbar-actions {
  gap: var(--space-sm);
}

.view-switcher {
  padding: 0.2rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.view-button {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  min-height: 34px;
  padding: 0.35rem 0.55rem;
  border-radius: calc(var(--radius-md) - 3px);
  color: var(--color-text-secondary);
  background: transparent;
  font-size: var(--fs-xs);
}

.view-button.active {
  color: var(--color-primary);
  background: rgba(31, 76, 130, 0.1);
  font-weight: 800;
}

.view-button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.sort-control {
  gap: 0.45rem;
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  font-weight: 700;
}

.sort-control select {
  min-height: 40px;
  padding-inline: 0.65rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text-primary);
  background: var(--color-surface);
  font: inherit;
}

.filter-trigger {
  gap: 0.4rem;
  min-height: 42px;
  padding: 0.55rem 0.85rem;
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  color: #172033;
  background: var(--color-cta);
  font-weight: 800;
}

.filter-count {
  display: grid;
  min-width: 21px;
  height: 21px;
  place-items: center;
  border-radius: 999px;
  color: #fff;
  background: var(--color-primary);
  font-size: 0.7rem;
}

.active-filters {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  margin-bottom: var(--space-lg);
  overflow-x: auto;
  padding-bottom: 0.35rem;
}

.active-filter-chip {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 0.4rem;
  min-height: 34px;
  padding: 0.35rem 0.65rem;
  border: 1px solid rgba(31, 76, 130, 0.2);
  border-radius: var(--radius-full);
  color: var(--color-primary);
  background: rgba(31, 76, 130, 0.08);
  font-size: var(--fs-xs);
  font-weight: 700;
}

.clear-filters {
  flex: 0 0 auto;
  min-height: 34px;
  padding-inline: 0.35rem;
  color: var(--color-text-secondary);
  background: transparent;
  font-size: var(--fs-xs);
  text-decoration: underline;
}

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

.state-banner--info {
  justify-content: flex-start;
  color: var(--color-primary);
  background: rgba(31, 76, 130, 0.08);
}

.state-banner--error {
  color: var(--color-error);
  background: rgba(239, 68, 68, 0.12);
}

.state-banner__action {
  color: inherit;
  background: transparent;
  font-weight: 800;
  text-decoration: underline;
}

.explorer-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.skeleton-card {
  overflow: hidden;
  cursor: default;
}

.skeleton-card:hover {
  transform: none;
}

.skeleton-card__image {
  aspect-ratio: 4 / 3;
}

.skeleton-card__body {
  display: grid;
  gap: var(--space-sm);
  padding: var(--space-md);
}

.skeleton-line {
  height: 14px;
}

.skeleton-line--wide {
  width: 80%;
}
.skeleton-line--short {
  width: 45%;
}

.empty-state {
  display: grid;
  min-height: 360px;
  place-items: center;
  align-content: center;
  gap: var(--space-sm);
  padding: var(--space-xl);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-xl);
  text-align: center;
  background: var(--color-surface);
}

.empty-state__icon {
  display: grid;
  width: 82px;
  height: 82px;
  place-items: center;
  border-radius: 50%;
  background: rgba(31, 76, 130, 0.08);
}

.empty-state h2 {
  margin: 0.35rem 0 0;
  color: var(--color-text-primary);
  font-size: var(--fs-xl);
}

.empty-state p {
  max-width: 520px;
  margin: 0;
  color: var(--color-text-secondary);
}

.empty-state__actions {
  display: flex;
  gap: var(--space-sm);
  margin-top: var(--space-sm);
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-md);
  margin-top: var(--space-xl);
}

.pagination-button {
  min-height: 42px;
  padding: 0.55rem 1rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-primary);
  background: var(--color-surface);
  font-weight: 700;
}

.pagination-button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.pagination-status {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}
[data-theme='dark'] .explorer-hero {
  background: radial-gradient(circle at 8% 0%, rgba(255, 140, 78, 0.08), transparent 34%), var(--color-surface);
}

[data-theme='dark'] .results-toolbar {
  background: var(--color-bg);
}

@media (max-width: 900px) {
  .explorer-hero {
    grid-template-columns: 1fr;
  }

  .explorer-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .view-switcher {
    display: none;
  }
}

@media (max-width: 600px) {
  .explorer-hero {
    margin-inline: calc(var(--space-md) * -1);
    padding: var(--space-lg) var(--space-md);
    border-inline: 0;
    border-radius: 0 0 var(--radius-xl) var(--radius-xl);
  }

  .explorer-search {
    grid-template-columns: auto minmax(0, 1fr);
    padding: 0.55rem 0.7rem;
  }

  .explorer-search .btn {
    grid-column: 1 / -1;
    width: 100%;
  }

  .category-tabs {
    margin-inline: calc(var(--space-md) * -1);
    padding-inline: var(--space-md);
  }

  .results-toolbar {
    position: sticky;
    top: 0;
    margin-inline: calc(var(--space-md) * -1);
    padding: 0.6rem var(--space-md);
    box-shadow: 0 5px 18px rgba(15, 35, 62, 0.08);
  }

  .results-count {
    white-space: nowrap;
  }

  .sort-control > span {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }

  .sort-control select {
    max-width: 118px;
  }

  .filter-trigger {
    padding-inline: 0.65rem;
  }

  .filter-trigger > :deep(.maskan-icon) {
    display: none;
  }

  .active-filters {
    margin-inline: calc(var(--space-md) * -1);
    padding-inline: var(--space-md);
  }

  .explorer-grid {
    grid-template-columns: 1fr;
  }

  .state-banner,
  .empty-state__actions,
  .pagination {
    align-items: stretch;
    flex-direction: column;
  }

  .pagination-status {
    order: -1;
    text-align: center;
  }
}
</style>
