<template>
  <div class="home-page">
    <div class="container">
      <section class="discovery-hero" aria-labelledby="discovery-title">
        <div class="discovery-copy">
          <p class="discovery-kicker">{{ $t('tenant_home.kicker') }}</p>
          <h1 id="discovery-title">{{ $t('tenant_home.title') }}</h1>
          <p>{{ $t('tenant_home.subtitle') }}</p>
        </div>
        <form class="property-search" @submit.prevent="submitSearch">
          <label class="search-field">
            <span>{{ $t('tenant_home.category') }}</span>
            <select v-model="search.category" class="form-input">
              <option value="all">{{ $t('explore.all_categories') }}</option>
              <option value="tourist">{{ $t('categories.tourist') }}</option>
              <option value="student">{{ $t('categories.student') }}</option>
              <option value="residential">{{ $t('categories.residential') }}</option>
            </select>
          </label>
          <label class="search-field">
            <span>{{ $t('tenant_home.city') }}</span>
            <select v-model="search.city" class="form-input">
              <option value="">{{ $t('property.all') }}</option>
              <option v-for="city in PROPERTY_CITY_OPTIONS" :key="city.value" :value="city.value">
                {{ $t(`cities.${city.key}`) }}
              </option>
            </select>
          </label>
          <label class="search-field">
            <span>{{ $t('booking.rental_type') }}</span>
            <select v-model="search.rentalType" class="form-input">
              <option value="">{{ $t('property.all') }}</option>
              <option value="daily">{{ $t('booking.rental_daily') }}</option>
              <option value="weekly">{{ $t('booking.rental_weekly') }}</option>
              <option value="monthly">{{ $t('booking.rental_monthly') }}</option>
              <option value="yearly">{{ $t('booking.rental_yearly') }}</option>
            </select>
          </label>
          <button class="btn btn-primary search-submit" type="submit">
            <MaskanIcon name="search" mode="dark" size="20px" />
            {{ $t('tenant_home.search') }}
          </button>
        </form>
      </section>

      <!-- Categories -->
      <section class="home-section" id="categories">
        <div class="section-heading">
          <div>
            <p class="section-kicker">{{ $t('tenant_home.browse_kicker') }}</p>
            <h2 class="section-title">{{ $t('tenant_home.browse_title') }}</h2>
          </div>
        </div>
        <div class="categories-row">
          <NuxtLink
            v-for="cat in categories"
            :key="cat.key"
            :to="{ path: localePath('/explore'), query: { category: cat.key, sort: 'recommended' } }"
            class="category-card"
          >
            <img :src="cat.image" :alt="$t(cat.label)" class="category-card-image" loading="eager" />
            <div class="category-card-overlay">
              <span class="category-card-icon">
                <MaskanIcon :name="cat.icon" mode="light" size="40px" />
              </span>
              <span class="category-card-title">{{ $t(cat.label) }}</span>
            </div>
          </NuxtLink>
        </div>
      </section>

      <!-- A single, calm recommendation section sourced only from top-level picks. -->
      <section
        v-if="isFeaturedLoading || featuredProperties.length || featuredLoadError"
        class="home-section recommendations-section"
        id="suggestions"
        @focusin="handleRotationFocusIn"
        @focusout="handleRotationFocusOut"
        @pointerdown="handleRotationPointerDown"
        @pointerup="handleRotationPointerEnd"
        @pointercancel="handleRotationPointerEnd"
        @pointerleave="handleRotationPointerEnd"
      >
        <div class="section-heading recommendations-heading">
          <div>
            <p class="section-kicker">{{ $t('tenant_home.recommended_kicker') }}</p>
            <h2 class="section-title">{{ $t('tenant_home.recommended_title') }}</h2>
            <p class="recommendations-subtitle">{{ $t('tenant_home.recommended_subtitle') }}</p>
          </div>
          <div class="recommendations-heading-actions">
            <NuxtLink
              :to="{ path: localePath('/explore'), query: { category: 'all', sort: 'recommended' } }"
              class="view-all-link"
            >
              {{ $t('tenant_home.view_all') }}
            </NuxtLink>
            <div
              v-if="hasMultipleFeaturedPages"
              class="recommendations-rotation-controls"
              role="group"
              :aria-label="$t('tenant_home.rotation_controls')"
            >
              <button
                type="button"
                class="rotation-button rotation-previous"
                :aria-label="$t('tenant_home.previous_recommendations')"
                @click="changeFeaturedPage(-1)"
              >
                <svg class="rotation-direction-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </button>
              <span class="rotation-status" aria-live="polite" aria-atomic="true">
                <template v-if="announcedFeaturedPage !== null">
                  {{ $t('tenant_home.rotation_status', { current: announcedFeaturedPage, total: featuredPageCount }) }}
                </template>
              </span>
              <button
                v-if="!prefersReducedMotion"
                type="button"
                class="rotation-button rotation-toggle"
                :class="{ 'is-paused': rotationPausedByUser }"
                :aria-label="$t(rotationPausedByUser ? 'tenant_home.resume_rotation' : 'tenant_home.pause_rotation')"
                @click="toggleRotation"
              >
                <svg v-if="rotationPausedByUser" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m9 7 8 5-8 5Z" />
                </svg>
                <svg v-else viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 7v10M16 7v10" />
                </svg>
              </button>
              <button
                type="button"
                class="rotation-button rotation-next"
                :aria-label="$t('tenant_home.next_recommendations')"
                @click="changeFeaturedPage(1)"
              >
                <svg class="rotation-direction-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m9 6 6 6-6 6" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        <div v-if="featuredLoadError" class="state-banner state-banner--error">
          <span>{{ $t('tenant_home.featured_load_failed') }}</span>
          <button class="state-banner__action" type="button" @click="refreshFeatured()">
            {{ $t('common.retry') }}
          </button>
        </div>

        <div v-else-if="isFeaturedLoading" class="property-grid recommendations-grid" aria-busy="true">
          <div v-for="i in 3" :key="i" class="property-card skeleton-card">
            <div class="skeleton skeleton-card__image"></div>
            <div class="skeleton-card__body">
              <div class="skeleton skeleton-line skeleton-line--wide"></div>
              <div class="skeleton skeleton-line"></div>
              <div class="skeleton skeleton-line skeleton-line--short"></div>
            </div>
          </div>
        </div>

        <div v-else class="recommendations-viewport" :class="{ 'is-previous': transitionDirection === -1 }">
          <Transition name="recommendations-swap">
            <div
              :key="featuredPageIndex"
              class="property-grid recommendations-grid"
              :data-recommendation-page="featuredPageIndex + 1"
            >
              <PropertyCard
                v-for="prop in visibleFeaturedProperties"
                :key="prop.id"
                :property="prop"
                @toggle-favorite="handleFeaturedFavorite"
              />
            </div>
          </Transition>
        </div>
      </section>

      <section v-if="recentProperties.length" class="home-section" id="recently-viewed">
        <div class="section-heading">
          <div>
            <p class="section-kicker">{{ $t('tenant_home.continue_kicker') }}</p>
            <h2 class="section-title">{{ $t('tenant_home.recently_viewed') }}</h2>
          </div>
        </div>
        <div class="property-grid recent-grid">
          <PropertyCard
            v-for="prop in recentProperties"
            :key="prop.id"
            :property="prop"
            @toggle-favorite="handleRecentFavorite"
          />
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Property, PropertyCategory, RentalType } from '~/types'
import { PROPERTY_CITY_OPTIONS } from '~~/shared/cities'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const router = useRouter()
const { toggleFavorite } = useProperties()

useHead({ title: () => `${t('nav.home')} — ${t('app.name')}` })

definePageMeta({
  layout: 'default',
})

const categories = [
  { key: 'tourist', icon: 'bed', label: 'categories.tourist', image: '/images/sections/tourist-apartments-rooms.webp' },
  { key: 'student', icon: 'student', label: 'categories.student', image: '/images/sections/student-housing.webp' },
  {
    key: 'residential',
    icon: 'building',
    label: 'categories.residential',
    image: '/images/sections/residential-apartments.webp',
  },
]

const search = reactive({
  category: 'all' as PropertyCategory | 'all',
  city: '',
  rentalType: '' as RentalType | '',
})
const recentProperties = ref<Property[]>([])

const {
  data: featuredResponse,
  pending: isFeaturedLoading,
  error: featuredRequestError,
  refresh: refreshFeatured,
} = useFetch<any>('/api/properties/featured', {
  query: computed(() => ({ limit: 6, locale: locale.value })),
  key: 'home-featured-properties',
})

const featuredProperties = computed<Property[]>(() => {
  if (!featuredResponse.value?.success) return []
  return Array.isArray(featuredResponse.value.data?.properties) ? featuredResponse.value.data.properties : []
})

const featuredLoadError = computed(() =>
  Boolean(featuredRequestError.value || (featuredResponse.value && !featuredResponse.value.success)),
)

const FEATURED_PAGE_SIZE = 3
const FEATURED_ROTATION_MS = 6000
const featuredPageIndex = ref(0)
const rotationPausedByUser = ref(false)
const isRotationFocusWithin = ref(false)
const isRotationPointerActive = ref(false)
const transitionDirection = ref<-1 | 1>(1)
const announcedFeaturedPage = ref<number | null>(null)
const pageIsVisible = ref(true)
const prefersReducedMotion = ref(false)
const featuredPageCount = computed(() => Math.max(1, Math.ceil(featuredProperties.value.length / FEATURED_PAGE_SIZE)))
const hasMultipleFeaturedPages = computed(() => featuredPageCount.value > 1)
const visibleFeaturedProperties = computed(() => {
  const properties = featuredProperties.value
  const visibleCount = Math.min(FEATURED_PAGE_SIZE, properties.length)
  if (!visibleCount) return []

  const start = (featuredPageIndex.value * FEATURED_PAGE_SIZE) % properties.length
  return Array.from({ length: visibleCount }, (_, offset) => properties[(start + offset) % properties.length]!)
})
const canAutoRotate = computed(
  () =>
    hasMultipleFeaturedPages.value &&
    !rotationPausedByUser.value &&
    !isRotationFocusWithin.value &&
    !isRotationPointerActive.value &&
    pageIsVisible.value &&
    !prefersReducedMotion.value &&
    !isFeaturedLoading.value &&
    !featuredLoadError.value,
)

let rotationTimer: ReturnType<typeof setInterval> | null = null
let reducedMotionQuery: MediaQueryList | null = null

function clearRotationTimer() {
  if (!rotationTimer) return
  clearInterval(rotationTimer)
  rotationTimer = null
}

function startRotationTimer() {
  clearRotationTimer()
  if (!import.meta.client || !canAutoRotate.value) return
  rotationTimer = setInterval(() => {
    transitionDirection.value = 1
    featuredPageIndex.value = (featuredPageIndex.value + 1) % featuredPageCount.value
  }, FEATURED_ROTATION_MS)
}

function changeFeaturedPage(direction: -1 | 1) {
  transitionDirection.value = direction
  featuredPageIndex.value = (featuredPageIndex.value + direction + featuredPageCount.value) % featuredPageCount.value
  announcedFeaturedPage.value = null
  nextTick(() => {
    announcedFeaturedPage.value = featuredPageIndex.value + 1
  })
  startRotationTimer()
}

function toggleRotation() {
  rotationPausedByUser.value = !rotationPausedByUser.value
}

function isRecommendationCardFocus(target: EventTarget | null) {
  return target instanceof HTMLElement && Boolean(target.closest('.recommendations-grid'))
}

function handleRotationFocusIn(event: FocusEvent) {
  isRotationFocusWithin.value = isRecommendationCardFocus(event.target)
}

function handleRotationFocusOut(event: FocusEvent) {
  isRotationFocusWithin.value = isRecommendationCardFocus(event.relatedTarget)
}

function handleRotationPointerDown(event: PointerEvent) {
  if (event.pointerType !== 'mouse') isRotationPointerActive.value = true
}

function handleRotationPointerEnd(event: PointerEvent) {
  if (event.pointerType !== 'mouse') isRotationPointerActive.value = false
}

function handleVisibilityChange() {
  pageIsVisible.value = document.visibilityState === 'visible'
}

function handleReducedMotionChange(event: MediaQueryListEvent) {
  prefersReducedMotion.value = event.matches
}

watch(canAutoRotate, startRotationTimer, { immediate: true })
watch(featuredPageCount, (count) => {
  if (featuredPageIndex.value >= count) featuredPageIndex.value = 0
  startRotationTimer()
})
watch(locale, () => {
  featuredPageIndex.value = 0
  startRotationTimer()
})

onMounted(() => {
  loadRecentProperties()
  pageIsVisible.value = document.visibilityState === 'visible'
  reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  prefersReducedMotion.value = reducedMotionQuery.matches
  reducedMotionQuery.addEventListener('change', handleReducedMotionChange)
  document.addEventListener('visibilitychange', handleVisibilityChange)
  startRotationTimer()
})

onBeforeUnmount(() => {
  clearRotationTimer()
  reducedMotionQuery?.removeEventListener('change', handleReducedMotionChange)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})

async function submitSearch() {
  await router.push({
    path: localePath('/explore'),
    query: {
      category: search.category,
      ...(search.city ? { city: search.city } : {}),
      ...(search.rentalType ? { rentalType: search.rentalType } : {}),
      sort: 'recommended',
    },
  })
}

function loadRecentProperties() {
  try {
    const stored = JSON.parse(localStorage.getItem('maskan_recent_properties') || '[]')
    recentProperties.value = Array.isArray(stored) ? stored.slice(0, 4) : []
  } catch {
    recentProperties.value = []
  }
}

async function handleFeaturedFavorite(property: Property) {
  const saved = await toggleFavorite(property.id, property.saved)
  if (saved !== null) property.saved = saved
}

async function handleRecentFavorite(property: Property) {
  const saved = await toggleFavorite(property.id, property.saved)
  if (saved !== null) {
    property.saved = saved
    localStorage.setItem('maskan_recent_properties', JSON.stringify(recentProperties.value))
  }
}
</script>

<style scoped>
.home-page {
  min-height: 100vh;
  background: var(--color-bg);
}

.discovery-hero {
  position: relative;
  overflow: hidden;
  display: grid;
  grid-template-columns: minmax(0, 0.75fr) minmax(520px, 1.25fr);
  align-items: center;
  gap: var(--space-xl);
  margin-bottom: var(--space-2xl);
  padding: clamp(1.5rem, 4vw, 3rem);
  border-radius: var(--radius-xl);
  color: #fff;
  background:
    radial-gradient(circle at 10% 0%, rgba(255, 107, 53, 0.34), transparent 38%),
    linear-gradient(135deg, var(--color-primary), #174f8f);
  box-shadow: var(--shadow-lg);
}

.discovery-copy {
  position: relative;
  z-index: 1;
}
.discovery-kicker,
.section-kicker {
  color: var(--color-cta);
  font-size: var(--fs-xs);
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.discovery-copy h1 {
  color: #fff;
  font-size: clamp(1.75rem, 3vw, var(--fs-3xl));
  line-height: 1.35;
  margin: var(--space-xs) 0 var(--space-sm);
}
.discovery-copy > p:last-child {
  color: rgba(255, 255, 255, 0.78);
  line-height: 1.8;
}

.property-search {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr)) auto;
  align-items: end;
  gap: var(--space-sm);
  padding: var(--space-md);
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-xl);
}

.search-field {
  display: grid;
  gap: 4px;
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  font-weight: 800;
}
.search-field .form-input {
  min-width: 0;
  background: var(--color-bg);
}
.search-submit {
  min-height: 48px;
  padding-inline: var(--space-lg);
  white-space: nowrap;
}

.property-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.home-section {
  margin-bottom: var(--space-2xl);
}

.recommendations-section {
  padding-block: var(--space-sm);
}

.recommendations-heading {
  align-items: flex-start;
}

.recommendations-heading-actions {
  display: flex;
  flex: 0 0 auto;
  align-items: flex-end;
  flex-direction: column;
  gap: var(--space-xs);
}

.recommendations-subtitle {
  max-width: 680px;
  margin-top: var(--space-xs);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: 1.7;
}

.view-all-link {
  flex: 0 0 auto;
  padding-block: 0.4rem;
  color: var(--color-primary);
  font-size: var(--fs-sm);
  font-weight: 800;
  text-decoration: none;
}

.view-all-link:hover {
  color: var(--color-cta);
  text-decoration: underline;
}

.view-all-link:focus-visible {
  border-radius: var(--radius-sm);
  outline: 3px solid var(--color-cta);
  outline-offset: 3px;
}

.recommendations-rotation-controls {
  position: relative;
  display: inline-flex;
  min-height: 38px;
  align-items: center;
  gap: 0.25rem;
  padding: 0.2rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
}

.rotation-button {
  display: inline-grid;
  width: 32px;
  height: 32px;
  place-items: center;
  padding: 0;
  border-radius: 50%;
  color: var(--color-text-secondary);
  background: transparent;
  transition:
    color var(--transition-fast),
    background var(--transition-fast),
    transform var(--transition-fast);
}

.rotation-button:hover {
  color: var(--color-primary);
  background: var(--color-bg);
}

.rotation-button:active {
  transform: scale(0.94);
}

.rotation-button:focus-visible {
  outline: 3px solid var(--color-cta);
  outline-offset: 1px;
}

.rotation-button svg {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2;
}

.rotation-toggle svg:first-child {
  fill: currentColor;
  stroke: currentColor;
}

.rotation-status {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  border: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}

.recommendations-viewport {
  --recommendations-enter-x: 32px;
  --recommendations-leave-x: -32px;
  display: grid;
}

.recommendations-viewport.is-previous {
  --recommendations-enter-x: -32px;
  --recommendations-leave-x: 32px;
}

[dir='rtl'] .recommendations-viewport {
  --recommendations-enter-x: -32px;
  --recommendations-leave-x: 32px;
}

[dir='rtl'] .recommendations-viewport.is-previous {
  --recommendations-enter-x: 32px;
  --recommendations-leave-x: -32px;
}

.recommendations-viewport > .recommendations-grid {
  grid-area: 1 / 1;
}

.recommendations-swap-enter-active,
.recommendations-swap-leave-active {
  will-change: opacity, transform;
  transition:
    opacity 420ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 420ms cubic-bezier(0.22, 1, 0.36, 1);
}

.recommendations-swap-enter-from {
  opacity: 0;
  transform: translateX(var(--recommendations-enter-x)) scale(0.985);
}

.recommendations-swap-leave-to {
  opacity: 0;
  transform: translateX(var(--recommendations-leave-x)) scale(0.985);
}

.recommendations-swap-leave-active {
  pointer-events: none;
}

[dir='rtl'] .rotation-direction-icon {
  transform: scaleX(-1);
}

.section-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: var(--space-md);
  margin-bottom: var(--space-lg);
}

.section-title {
  font-size: var(--fs-xl);
  font-weight: 700;
  color: var(--color-text-primary);
  margin-bottom: 0;
}

.recent-grid {
  grid-template-columns: repeat(4, 1fr);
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
  background: var(--color-cta-light);
  color: var(--color-cta);
}

.state-banner--error {
  background: rgba(239, 68, 68, 0.12);
  color: var(--color-error);
}

.state-banner__action {
  color: inherit;
  background: transparent;
  font-weight: 800;
  text-decoration: underline;
}

.skeleton-card {
  cursor: default;
}

.skeleton-card:hover {
  transform: none;
}

.skeleton-card__image {
  height: 200px;
  border-radius: 0;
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

@media (max-width: 600px) {
  .discovery-hero {
    grid-template-columns: 1fr;
    margin-inline: calc(var(--space-md) * -1);
    border-radius: 0 0 var(--radius-xl) var(--radius-xl);
    padding: var(--space-xl) var(--space-md);
  }
  .property-search {
    grid-template-columns: 1fr;
  }
  .search-submit {
    width: 100%;
  }
  .property-grid {
    grid-template-columns: 1fr;
  }
  .recent-grid {
    display: flex;
    overflow-x: auto;
    margin-inline: calc(var(--space-md) * -1);
    padding: 0 var(--space-md) var(--space-sm);
    scroll-snap-type: x mandatory;
  }
  .recent-grid :deep(.property-card) {
    flex: 0 0 min(82vw, 320px);
    scroll-snap-align: start;
  }
  .recommendations-heading {
    align-items: flex-start;
    flex-direction: column;
  }
  .recommendations-heading-actions {
    width: 100%;
    align-items: center;
    flex-direction: row;
    justify-content: space-between;
  }
  .recommendations-grid {
    display: flex;
    overflow-x: auto;
    margin-inline: calc(var(--space-md) * -1);
    padding: 0 var(--space-md) var(--space-sm);
    scroll-padding-inline: var(--space-md);
    scroll-snap-type: x mandatory;
  }
  .recommendations-grid :deep(.property-card) {
    flex: 0 0 min(82vw, 320px);
    scroll-snap-align: start;
  }

  .state-banner {
    align-items: flex-start;
    flex-direction: column;
  }
}

@media (prefers-reduced-motion: reduce) {
  .recommendations-swap-enter-active,
  .recommendations-swap-leave-active,
  .rotation-button {
    transition: none;
  }
}

@media (min-width: 601px) and (max-width: 1050px) {
  .discovery-hero {
    grid-template-columns: 1fr;
  }
  .property-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .recent-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
