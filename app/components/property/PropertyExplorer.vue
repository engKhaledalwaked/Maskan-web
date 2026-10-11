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
        v-for="option in categoryOptions"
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

    <Teleport to="body">
      <Transition name="sheet-fade">
        <div v-if="showFilters" class="filter-overlay" @click.self="closeFilters()" @keydown="handleDialogKeydown">
          <section
            id="explorer-filter-sheet"
            ref="filterSheet"
            class="filter-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="filter-sheet-title"
          >
            <header class="filter-sheet__header">
              <div>
                <p>{{ $t('explore.refine_kicker') }}</p>
                <h2 id="filter-sheet-title">{{ $t('explore.filter_title') }}</h2>
              </div>
              <button
                ref="filterClose"
                type="button"
                class="sheet-close"
                :aria-label="$t('common.close')"
                @click="closeFilters()"
              >
                <span aria-hidden="true">×</span>
              </button>
            </header>

            <form class="filter-form" @submit.prevent="applyFilters">
              <label class="filter-field">
                <span>{{ $t('tenant_home.category') }}</span>
                <select v-model="draft.category" class="form-input" @change="normalizeDraftForCategory">
                  <option v-for="option in categoryOptions" :key="option.value" :value="option.value">
                    {{ $t(option.label) }}
                  </option>
                </select>
              </label>

              <label class="filter-field">
                <span>{{ $t('tenant_home.city') }}</span>
                <select v-model="draft.city" class="form-input">
                  <option value="">{{ $t('explore.any_city') }}</option>
                  <option v-for="city in PROPERTY_CITY_OPTIONS" :key="city.value" :value="city.value">
                    {{ $t(`cities.${city.key}`) }}
                  </option>
                </select>
              </label>

              <label class="filter-field">
                <span>{{ $t('booking.rental_type') }}</span>
                <select v-model="draft.rentalType" class="form-input">
                  <option value="">{{ $t('explore.any_rental_type') }}</option>
                  <option v-for="type in rentalTypeOptions" :key="type" :value="type">
                    {{ $t(`booking.rental_${type}`) }}
                  </option>
                </select>
              </label>

              <fieldset class="filter-field filter-field--wide">
                <legend>{{ $t('explore.price_range') }}</legend>
                <div class="price-range">
                  <label>
                    <span class="sr-only">{{ $t('explore.minimum_price') }}</span>
                    <LatinNumberInput v-model="draft.minPrice" class="form-input" :placeholder="$t('common.min')" />
                  </label>
                  <span aria-hidden="true">—</span>
                  <label>
                    <span class="sr-only">{{ $t('explore.maximum_price') }}</span>
                    <LatinNumberInput v-model="draft.maxPrice" class="form-input" :placeholder="$t('common.max')" />
                  </label>
                </div>
              </fieldset>

              <label
                v-if="draft.category === 'tourist' || draft.category === 'residential' || draft.category === 'all'"
                class="filter-field"
              >
                <span>{{ $t('explore.bedrooms_at_least') }}</span>
                <select v-model="draft.bedrooms" class="form-input">
                  <option value="">{{ $t('property.all') }}</option>
                  <option v-for="bedroom in [1, 2, 3, 4]" :key="bedroom" :value="String(bedroom)">
                    {{ $t('explore.bedrooms_count', { count: bedroom }) }}
                  </option>
                </select>
              </label>

              <fieldset v-if="amenityOptions.length" class="filter-field filter-field--wide amenities-fieldset">
                <legend>{{ $t('explore.amenities_label') }}</legend>
                <div class="amenity-options">
                  <label v-for="amenity in amenityOptions" :key="amenity" class="amenity-option">
                    <input v-model="draft.amenities" type="checkbox" :value="amenity" />
                    <span>{{ $t(`explore.amenity_${amenity}`) }}</span>
                  </label>
                </div>
              </fieldset>

              <p class="category-hint filter-field--wide">
                <MaskanIcon :name="currentCategoryIcon" size="19px" />
                {{ draftCategoryHint }}
              </p>

              <footer class="filter-sheet__actions filter-field--wide">
                <button type="button" class="btn btn-ghost" @click="resetDraft">
                  {{ $t('property.reset') }}
                </button>
                <button type="submit" class="btn btn-primary">
                  {{ $t('explore.show_results') }}
                </button>
              </footer>
            </form>
          </section>
        </div>
      </Transition>
    </Teleport>
  </section>
</template>

<script setup lang="ts">
import type { Property, PropertyCategory, RentalType } from '~/types'
import type { PropertySearchFilters, PropertySort } from '~/composables/useProperties'
import { PROPERTY_CITY_OPTIONS, normalizeCityName } from '~~/shared/cities'
import { parseLocalizedNumber } from '~~/shared/numericInput'

type ExplorerCategory = PropertyCategory | 'all'
type FilterKey = 'search' | 'city' | 'rentalType' | 'minPrice' | 'maxPrice' | 'bedrooms' | 'amenities'

interface ExplorerState {
  category: ExplorerCategory
  search: string
  city: string
  rentalType: RentalType | ''
  minPrice: string
  maxPrice: string
  bedrooms: string
  amenities: string[]
  sort: PropertySort
  page: number
}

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

const categoryOptions: Array<{ value: ExplorerCategory; label: string; icon: string }> = [
  { value: 'all', label: 'explore.all_categories', icon: 'search' },
  { value: 'tourist', label: 'categories.tourist', icon: 'bed' },
  { value: 'student', label: 'categories.student', icon: 'student' },
  { value: 'residential', label: 'categories.residential', icon: 'building' },
]

const sortOptions: Array<{ value: PropertySort; label: string }> = [
  { value: 'recommended', label: 'property.recommended' },
  { value: 'newest', label: 'explore.sort_newest' },
  { value: 'price_low', label: 'property.lowest_price' },
  { value: 'price_high', label: 'property.highest_price' },
  { value: 'rating', label: 'property.top_rated' },
]

const active = reactive<ExplorerState>(readStateFromRoute())
const draft = reactive<ExplorerState>(cloneState(active))
const searchDraft = ref(active.search)
const showFilters = ref(false)
const filterTrigger = ref<HTMLButtonElement | null>(null)
const filterClose = ref<HTMLButtonElement | null>(null)
const filterSheet = ref<HTMLElement | null>(null)
let pageReady = false
let previousBodyOverflow = ''

const pageTitle = computed(() =>
  active.category === 'all'
    ? t('explore.title')
    : t('explore.category_title', { category: t(`categories.${active.category}`) }),
)

const pageSubtitle = computed(() => t(`explore.category_help.${active.category}`))
const draftCategoryHint = computed(() => t(`explore.category_help.${draft.category}`))
const emptyDescription = computed(() =>
  activeFilterChips.value.length ? t('explore.empty_filtered_desc') : t('explore.empty_default_desc'),
)

const currentCategoryIcon = computed(
  () => categoryOptions.find((option) => option.value === draft.category)?.icon || 'home',
)

const formattedTotal = computed(() => formatNumber(pagination.value.total))
const formattedPage = computed(() => formatNumber(active.page))
const formattedTotalPages = computed(() => formatNumber(pagination.value.totalPages))

const rentalTypeOptions = computed<RentalType[]>(() => {
  if (draft.category === 'tourist') return ['daily', 'weekly']
  if (draft.category === 'student') return ['weekly', 'monthly', 'yearly']
  if (draft.category === 'residential') return ['monthly', 'yearly']
  return ['daily', 'weekly', 'monthly', 'yearly']
})

const amenityOptions = computed(() => {
  if (draft.category === 'tourist') return ['wifi', 'ac', 'parking']
  if (draft.category === 'student') return ['wifi', 'furnished', 'study_desk', 'parking']
  if (draft.category === 'residential') return ['parking', 'elevator', 'ac']
  return ['wifi', 'parking', 'ac', 'elevator', 'furnished']
})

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

onBeforeUnmount(() => {
  unlockBodyScroll()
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

function cloneState(source: ExplorerState): ExplorerState {
  return { ...source, amenities: [...source.amenities] }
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
    ...cloneState(active),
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
  const allowedRentalTypes =
    category === 'tourist'
      ? ['daily', 'weekly']
      : category === 'student'
        ? ['weekly', 'monthly', 'yearly']
        : category === 'residential'
          ? ['monthly', 'yearly']
          : ['daily', 'weekly', 'monthly', 'yearly']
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
  Object.assign(draft, cloneState(active))
  showFilters.value = true
  if (import.meta.client) {
    previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
  nextTick(() => filterClose.value?.focus())
}

function closeFilters(restoreFocus = true) {
  if (!showFilters.value) return
  showFilters.value = false
  unlockBodyScroll()
  if (restoreFocus) nextTick(() => filterTrigger.value?.focus())
}

function unlockBodyScroll() {
  if (import.meta.client && document.body.style.overflow === 'hidden') {
    document.body.style.overflow = previousBodyOverflow
  }
}

function resetDraft() {
  Object.assign(draft, {
    ...cloneState(active),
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

function normalizeDraftForCategory() {
  if (!rentalTypeOptions.value.includes(draft.rentalType as RentalType)) draft.rentalType = ''
  if (draft.category === 'student') draft.bedrooms = ''
  draft.amenities = draft.amenities.filter((amenity) => amenityOptions.value.includes(amenity))
}

function applyFilters() {
  const minPrice = parseLocalizedNumber(draft.minPrice, { min: 0 })
  const maxPrice = parseLocalizedNumber(draft.maxPrice, { min: 0 })
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    const previousMin = draft.minPrice
    draft.minPrice = draft.maxPrice
    draft.maxPrice = previousMin
  }

  closeFilters(false)
  void commitState({ ...cloneState(draft), page: 1 })
}

function handleDialogKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    closeFilters()
    return
  }
  if (event.key !== 'Tab' || !filterSheet.value) return

  const focusable = Array.from(
    filterSheet.value.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((element) => !element.hasAttribute('hidden'))
  if (!focusable.length) return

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

.explorer-kicker,
.filter-sheet__header p {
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
.pagination-button:focus-visible,
.sheet-close:focus-visible,
.amenity-option:has(input:focus-visible) {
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

.filter-overlay {
  position: fixed;
  inset: 0;
  z-index: 1300;
  display: grid;
  place-items: center;
  padding: var(--space-md);
  background: rgba(8, 20, 36, 0.66);
  backdrop-filter: blur(4px);
}

.filter-sheet {
  width: min(720px, 100%);
  max-height: min(88vh, 780px);
  overflow-y: auto;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  color: var(--color-text-primary);
  background: var(--color-surface);
  box-shadow: var(--shadow-xl);
}

.filter-sheet__header {
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-md);
  padding: var(--space-lg);
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface);
}

.filter-sheet__header h2 {
  margin: 0;
  font-size: var(--fs-xl);
}

.sheet-close {
  display: grid;
  width: 42px;
  height: 42px;
  flex: 0 0 auto;
  place-items: center;
  border: 1px solid var(--color-border);
  border-radius: 50%;
  color: var(--color-text-primary);
  background: var(--color-bg);
  font-size: 1.45rem;
  line-height: 1;
}

.filter-form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-lg);
  padding: var(--space-lg);
}

.filter-field {
  display: grid;
  min-width: 0;
  gap: 0.45rem;
  margin: 0;
}

.filter-field > span,
.filter-field legend {
  color: var(--color-text-primary);
  font-size: var(--fs-sm);
  font-weight: 800;
}

.filter-field--wide {
  grid-column: 1 / -1;
}

.price-range {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: var(--space-sm);
}

.price-range label {
  min-width: 0;
}

.amenity-options {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm);
}

.amenity-option {
  position: relative;
  cursor: pointer;
}

.amenity-option input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}

.amenity-option span {
  display: inline-flex;
  min-height: 38px;
  align-items: center;
  padding: 0.4rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  color: var(--color-text-secondary);
  background: var(--color-bg);
  font-size: var(--fs-sm);
  font-weight: 700;
}

.amenity-option input:checked + span {
  border-color: var(--color-primary);
  color: var(--color-primary);
  background: rgba(31, 76, 130, 0.1);
}

.category-hint {
  display: flex;
  align-items: flex-start;
  gap: var(--space-sm);
  margin: 0;
  padding: var(--space-md);
  border-radius: var(--radius-md);
  color: var(--color-text-secondary);
  background: var(--color-bg);
  font-size: var(--fs-sm);
  line-height: 1.7;
}

.filter-sheet__actions {
  position: sticky;
  bottom: calc(var(--space-lg) * -1);
  display: flex;
  justify-content: flex-end;
  gap: var(--space-sm);
  margin: 0 calc(var(--space-lg) * -1) calc(var(--space-lg) * -1);
  padding: var(--space-md) var(--space-lg);
  border-top: 1px solid var(--color-border);
  background: var(--color-surface);
}

.filter-sheet__actions .btn {
  min-width: 150px;
}

.sheet-fade-enter-active,
.sheet-fade-leave-active {
  transition: opacity var(--transition-fast);
}

.sheet-fade-enter-active .filter-sheet,
.sheet-fade-leave-active .filter-sheet {
  transition: transform var(--transition-base);
}

.sheet-fade-enter-from,
.sheet-fade-leave-to {
  opacity: 0;
}

.sheet-fade-enter-from .filter-sheet,
.sheet-fade-leave-to .filter-sheet {
  transform: translateY(18px);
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

  .filter-overlay {
    align-items: end;
    padding: 0;
  }

  .filter-sheet {
    width: 100%;
    max-height: min(92vh, 860px);
    border-width: 1px 0 0;
    border-radius: var(--radius-xl) var(--radius-xl) 0 0;
  }

  .filter-form {
    grid-template-columns: 1fr;
    padding: var(--space-md);
  }

  .filter-field--wide {
    grid-column: auto;
  }

  .filter-sheet__header {
    padding: var(--space-md);
  }

  .filter-sheet__actions {
    bottom: calc(var(--space-md) * -1);
    margin: 0 calc(var(--space-md) * -1) calc(var(--space-md) * -1);
    padding: var(--space-md) var(--space-md) calc(var(--space-md) + env(safe-area-inset-bottom));
  }

  .filter-sheet__actions .btn {
    min-width: 0;
    flex: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sheet-fade-enter-active,
  .sheet-fade-leave-active,
  .sheet-fade-enter-active .filter-sheet,
  .sheet-fade-leave-active .filter-sheet {
    transition: none;
  }
}
</style>
