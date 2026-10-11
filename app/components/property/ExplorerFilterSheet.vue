<template>
  <Teleport to="body">
    <Transition name="sheet-fade">
      <div v-if="open" class="filter-overlay" @click.self="emit('close')" @keydown="handleDialogKeydown">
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
              @click="emit('close')"
            >
              <span aria-hidden="true">×</span>
            </button>
          </header>

          <form class="filter-form" @submit.prevent="applyFilters">
            <label class="filter-field">
              <span>{{ $t('tenant_home.category') }}</span>
              <select v-model="draft.category" class="form-input" @change="normalizeDraftForCategory">
                <option v-for="option in explorerCategoryOptions" :key="option.value" :value="option.value">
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

            <label v-if="draft.category !== 'student'" class="filter-field">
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
              {{ $t(`explore.category_help.${draft.category}`) }}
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
</template>

<script setup lang="ts">
import type { RentalType } from '~/types'
import { PROPERTY_CITY_OPTIONS } from '~~/shared/cities'
import { parseLocalizedNumber } from '~~/shared/numericInput'
import {
  amenitiesForCategory,
  cloneExplorerState,
  explorerCategoryOptions,
  rentalTypesForCategory,
  type ExplorerState,
} from '~/utils/explorer'

const props = defineProps<{
  open: boolean
  state: ExplorerState
}>()

const emit = defineEmits<{
  close: []
  apply: [state: ExplorerState]
}>()

const draft = reactive<ExplorerState>(cloneExplorerState(props.state))
const filterClose = ref<HTMLButtonElement | null>(null)
const filterSheet = ref<HTMLElement | null>(null)
let previousBodyOverflow = ''

const rentalTypeOptions = computed(() => rentalTypesForCategory(draft.category))
const amenityOptions = computed(() => amenitiesForCategory(draft.category))
const currentCategoryIcon = computed(
  () => explorerCategoryOptions.find((option) => option.value === draft.category)?.icon || 'home',
)

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      Object.assign(draft, cloneExplorerState(props.state))
      lockBodyScroll()
      nextTick(() => filterClose.value?.focus())
    } else {
      unlockBodyScroll()
    }
  },
)

onBeforeUnmount(unlockBodyScroll)

function lockBodyScroll() {
  if (!import.meta.client) return
  previousBodyOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
}

function unlockBodyScroll() {
  if (import.meta.client && document.body.style.overflow === 'hidden') {
    document.body.style.overflow = previousBodyOverflow
  }
}

function resetDraft() {
  Object.assign(draft, {
    ...cloneExplorerState(props.state),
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
  emit('apply', cloneExplorerState(draft))
}

function handleDialogKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    emit('close')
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
</script>

<style scoped>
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

.filter-sheet__header p {
  margin: 0 0 0.25rem;
  color: var(--color-cta);
  font-size: var(--fs-xs);
  font-weight: 800;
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

.sheet-close:focus-visible,
.amenity-option:has(input:focus-visible) {
  outline: 3px solid var(--color-cta);
  outline-offset: 2px;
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

@media (max-width: 600px) {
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
