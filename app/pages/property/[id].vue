<template>
  <div class="property-detail-page">
    <div class="container detail-container">
      <nav class="detail-breadcrumb" :aria-label="$t('property.breadcrumb_label')">
        <NuxtLink :to="localePath('/home')">{{ $t('common.back') }}</NuxtLink>
        <span aria-hidden="true">/</span>
        <span v-if="property" aria-current="page">{{ property.name }}</span>
      </nav>

      <div v-if="isDemo" class="state-banner state-banner--demo" role="note">
        <span class="state-banner__icon"><MaskanIcon name="shield" size="22px" /></span>
        <span>
          <strong>{{ $t('property.demo_badge') }}</strong>
          {{ $t('property.demo_actions_disabled') }}
        </span>
      </div>

      <div v-if="error" class="state-banner state-banner--error" role="alert">
        <span>{{ error }}</span>
        <button class="state-banner__action" type="button" @click="loadProperty">
          {{ $t('common.retry') }}
        </button>
      </div>

      <div v-if="isLoading && !property" class="detail-grid detail-grid--loading" aria-busy="true">
        <main class="detail-content">
          <section class="detail-gallery skeleton-panel" :aria-label="$t('common.loading')">
            <div class="skeleton skeleton-detail-image"></div>
          </section>
          <section class="detail-surface skeleton-panel">
            <div class="skeleton skeleton-line skeleton-line--wide"></div>
            <div class="skeleton skeleton-line"></div>
            <div class="skeleton skeleton-line skeleton-line--short"></div>
          </section>
        </main>
        <aside class="detail-aside">
          <section class="detail-surface skeleton-panel">
            <div class="skeleton skeleton-line skeleton-line--wide"></div>
            <div class="skeleton skeleton-line"></div>
            <div class="skeleton skeleton-line"></div>
          </section>
        </aside>
      </div>

      <template v-else-if="property">
        <div class="detail-grid">
          <main class="detail-content">
            <PropertyGallery
              :images="property.images || []"
              :name="property.name"
              :category="property.category"
              :demo="isDemo"
            />

            <article class="detail-surface detail-summary">
              <header class="detail-title-row">
                <div>
                  <div class="detail-eyebrow-row">
                    <span class="detail-category">{{ $t(`categories.${property.category}`) }}</span>
                    <span class="detail-badge" :class="`is-${property.availability || 'unknown'}`">
                      {{ $t(`property.${property.availability || 'unknown'}`) }}
                    </span>
                  </div>
                  <h1 class="detail-title">{{ property.name }}</h1>
                  <p class="detail-location">
                    <MaskanIcon name="location" size="20px" />
                    <bdi>{{ locationText }}</bdi>
                  </p>
                </div>

                <div class="detail-actions">
                  <button
                    class="detail-icon-action"
                    :class="{ saved: property.saved }"
                    type="button"
                    :aria-pressed="property.saved"
                    :aria-label="
                      property.saved ? $t('property.remove_from_favorites') : $t('property.add_to_favorites')
                    "
                    @click="handleFavorite"
                  >
                    <MaskanIcon name="heart" size="21px" />
                  </button>
                  <button
                    type="button"
                    class="detail-icon-action"
                    :aria-label="$t('property.share')"
                    @click="shareProperty"
                  >
                    <MaskanIcon name="arrows" size="21px" />
                  </button>
                </div>
              </header>

              <p v-if="shareStatus" class="share-status" role="status">{{ shareStatus }}</p>

              <div class="detail-price-row">
                <p class="detail-price">
                  <small v-if="availableUnitsCount > 1">{{ $t('booking.starting_from') }}</small>
                  <bdi>{{ formatPrice(property.price) }}</bdi>
                  <span>{{ $t(priceLabelKey) }}</span>
                </p>
                <div class="rating-summary">
                  <MaskanIcon name="review" size="19px" />
                  <template v-if="property.rating">
                    <strong>{{ property.rating.toFixed(1) }}</strong>
                    <span>· {{ property.reviewCount || 0 }} {{ $t('property.reviews') }}</span>
                  </template>
                  <span v-else>{{ $t('reviews.no_ratings') }}</span>
                </div>
              </div>

              <div class="detail-stats">
                <div class="detail-stat">
                  <MaskanIcon name="bed" size="23px" />
                  <span
                    ><strong>{{ activeUnit?.bedrooms ?? property.bedrooms ?? '—' }}</strong
                    ><small>{{ $t('property.bedrooms') }}</small></span
                  >
                </div>
                <div class="detail-stat">
                  <MaskanIcon name="home" size="23px" />
                  <span
                    ><strong>{{ activeUnit?.bathrooms ?? property.bathrooms ?? '—' }}</strong
                    ><small>{{ $t('property.bathrooms') }}</small></span
                  >
                </div>
                <div class="detail-stat">
                  <MaskanIcon name="stats" size="23px" />
                  <span
                    ><strong>{{ activeUnit?.area ?? property.area ?? '—' }}</strong
                    ><small>{{ $t('property.area_unit') }}</small></span
                  >
                </div>
              </div>

              <div v-if="property.description" class="detail-section">
                <h2>{{ $t('property.about_title') }}</h2>
                <p class="detail-description">{{ property.description }}</p>
              </div>

              <div v-if="activeAmenities.length" class="detail-section">
                <h2>{{ $t('property.amenities') }}</h2>
                <div class="detail-pills">
                  <span v-for="amenity in activeAmenities" :key="amenity" class="detail-pill">
                    <MaskanIcon :name="amenity" size="18px" />
                    {{ amenityLabel(amenity) }}
                  </span>
                </div>
              </div>
            </article>

            <PropertyInfoCards :location="property.location" />

            <ReviewList ref="reviewListRef" :property-id="property.id" />
            <ReviewForm :property-id="property.id" @submitted="onReviewSubmitted" />
          </main>

          <aside class="detail-aside" :aria-label="$t('booking.request_title')">
            <div ref="bookingSection" class="detail-aside__sticky">
              <BookingPanel
                :property="property"
                :units="bookingUnits"
                :demo="isDemo"
                @booked="onBooked"
                @unit-changed="selectedUnitId = $event"
              />

              <PropertyHostCard
                :host="hostContext"
                :property-id="property.id"
                :property-name="property.name"
                :contact-phone="property.contactPhone"
                :demo="isDemo"
              />
            </div>
          </aside>
        </div>

        <section v-if="similarProperties.length" class="similar-section" aria-labelledby="similar-title">
          <header class="section-heading">
            <div>
              <p>{{ $t('property.similar_kicker') }}</p>
              <h2 id="similar-title">{{ $t('property.similar_title') }}</h2>
            </div>
            <NuxtLink :to="similarBrowsePath" class="text-link">{{ $t('property.view_more') }}</NuxtLink>
          </header>
          <div class="similar-grid">
            <PropertyCard v-for="item in similarProperties" :key="item.id" :property="item" />
          </div>
        </section>
      </template>

      <section v-else-if="hasAttemptedLoad" class="empty-state">
        <div class="empty-icon"><MaskanIcon name="home" size="64px" /></div>
        <h2 class="empty-title">{{ $t('property.no_results') }}</h2>
        <button type="button" class="btn btn-secondary" @click="loadProperty">
          {{ $t('common.retry') }}
        </button>
      </section>
    </div>

    <div v-if="property && isBookable && !isDemo" class="mobile-booking-dock">
      <div class="mobile-booking-dock__price">
        <small>{{ availableUnitsCount > 1 ? $t('booking.starting_from') : $t('property.price') }}</small>
        <strong
          ><bdi>{{ formatPrice(property.price) }}</bdi> <span>{{ $t(priceLabelKey) }}</span></strong
        >
      </div>
      <button type="button" class="btn btn-primary" @click="scrollToBooking">
        {{ $t('booking.send_request') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Property } from '~/types'
import type { PropertyHost } from '~/components/property/PropertyHostCard.vue'
import { getDemoProperties, getDemoPropertyById, isDemoProperty } from '~/utils/demoProperties'

definePageMeta({ layout: 'default' })

const route = useRoute()
const localePath = useLocalePath()
const { locale, t } = useI18n()
const { formatPrice } = useUtils()
const { getAuthHeaders } = useAuth()
const { fetchPropertyById, toggleFavorite, isLoading, error, usingFallback } = useProperties()

const id = computed(() => String(route.params.id || ''))
const property = ref<Property | null>(import.meta.dev ? getDemoPropertyById(id.value) : null)
const selectedUnitId = ref(property.value?.unitId || '')
const bookingUnits = ref<any[]>([])
const hostContext = ref<PropertyHost | null>(null)
const similarProperties = ref<Property[]>([])
const hasAttemptedLoad = ref(false)
const bookingSection = ref<HTMLElement | null>(null)
const reviewListRef = ref<any>(null)
const shareStatus = ref('')
let activeLoad = 0
let shareStatusTimer: ReturnType<typeof setTimeout> | null = null

useHead({
  title: () => (property.value ? `${property.value.name} — ${t('app.name')}` : t('app.name')),
  meta: [
    {
      name: 'description',
      content: () => property.value?.description || t('property.page_description'),
    },
  ],
})

const isDemo = computed(() => usingFallback.value || isDemoProperty(property.value))
const availableUnitsCount = computed(() =>
  bookingUnits.value.length
    ? bookingUnits.value.filter((unit) => unit.available).length
    : property.value?.availability === 'available'
      ? 1
      : 0,
)
const activeUnit = computed(() => bookingUnits.value.find((unit) => unit.id === selectedUnitId.value) || null)
const activeAmenities = computed<string[]>(() =>
  activeUnit.value?.amenities?.length ? activeUnit.value.amenities : property.value?.amenities || [],
)
const isBookable = computed(() =>
  Boolean(
    property.value?.unitId &&
      (bookingUnits.value.length ? availableUnitsCount.value > 0 : property.value.availability === 'available'),
  ),
)

const locationText = computed(() => {
  if (!property.value) return ''
  const location = property.value.location as any
  if (typeof location === 'string') return location
  return [location.city, location.district, location.address].filter(Boolean).join(locale.value === 'ar' ? '، ' : ', ')
})
const priceLabelKey = computed(() => {
  const label = property.value?.priceLabel || 'per_month'
  return label.startsWith('property.') ? label : `property.${label}`
})
const similarBrowsePath = computed(() => localePath(`/properties/${property.value?.category || 'residential'}`))

async function loadProperty() {
  const loadId = ++activeLoad
  hasAttemptedLoad.value = false
  const result = await fetchPropertyById(id.value)
  if (loadId !== activeLoad) return

  property.value = result || (import.meta.dev ? getDemoPropertyById(id.value) : null)
  selectedUnitId.value = property.value?.unitId || ''
  bookingUnits.value = []
  hostContext.value = null
  similarProperties.value = []
  hasAttemptedLoad.value = true
  rememberProperty(property.value)

  if (property.value) {
    await Promise.all([loadBookingContext(loadId), loadSimilarProperties(loadId)])
  }
}

async function loadBookingContext(loadId: number) {
  if (!property.value || usingFallback.value || id.value.startsWith('demo-')) return
  try {
    const response = await $fetch<any>(`/api/properties/${property.value.id}/booking-context`, {
      headers: await getAuthHeaders(),
    })
    if (loadId !== activeLoad || !response.success) return
    bookingUnits.value = response.data?.units || []
    hostContext.value = response.data?.host || null
    const currentAvailable = bookingUnits.value.some((unit) => unit.id === selectedUnitId.value && unit.available)
    if (!currentAvailable) {
      selectedUnitId.value = bookingUnits.value.find((unit) => unit.available)?.id || ''
    }
  } catch {
    bookingUnits.value = []
    hostContext.value = null
  }
}

async function loadSimilarProperties(loadId: number) {
  if (!property.value) return
  const currentProperty = property.value
  try {
    const response = await $fetch<any>('/api/properties', {
      query: {
        category: currentProperty.category,
        city: typeof currentProperty.location === 'string' ? undefined : currentProperty.location.city,
        page: 1,
        perPage: 4,
      },
      headers: await getAuthHeaders(),
    })
    if (loadId !== activeLoad) return
    const items = response.success ? response.data?.properties || [] : []
    similarProperties.value = items.filter((item: Property) => item.id !== currentProperty.id).slice(0, 3)
  } catch {
    if (loadId !== activeLoad) return
    similarProperties.value = getDemoProperties(currentProperty.category)
      .filter((item) => item.id !== currentProperty.id)
      .slice(0, 3)
  }
}

async function handleFavorite() {
  if (!property.value) return
  const updated = await toggleFavorite(property.value.id, property.value.saved)
  if (updated !== null) property.value.saved = updated
}

async function shareProperty() {
  if (!import.meta.client || !property.value) return
  const shareData = { title: property.value.name, text: property.value.description || '', url: window.location.href }
  try {
    if (navigator.share) {
      await navigator.share(shareData)
      return
    }
    await navigator.clipboard.writeText(window.location.href)
    setShareStatus(t('property.link_copied'))
  } catch (shareError: any) {
    if (shareError?.name !== 'AbortError') setShareStatus(t('property.share_failed'))
  }
}

function setShareStatus(message: string) {
  shareStatus.value = message
  if (shareStatusTimer) clearTimeout(shareStatusTimer)
  shareStatusTimer = setTimeout(() => {
    shareStatus.value = ''
  }, 2800)
}

function onBooked(_bookingId: string) {
  loadProperty()
}

function onReviewSubmitted() {
  reviewListRef.value?.refresh?.()
  loadProperty()
}

function amenityLabel(amenity: string) {
  const translated = t(`property.amenity_${amenity}`)
  return translated === `property.amenity_${amenity}` ? amenity.replaceAll('_', ' ') : translated
}

function scrollToBooking() {
  bookingSection.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function rememberProperty(value: Property | null) {
  if (!import.meta.client || !value) return
  try {
    const stored = JSON.parse(localStorage.getItem('maskan_recent_properties') || '[]')
    const recent = Array.isArray(stored) ? stored.filter((item: Property) => item.id !== value.id) : []
    localStorage.setItem('maskan_recent_properties', JSON.stringify([value, ...recent].slice(0, 4)))
  } catch {
    localStorage.setItem('maskan_recent_properties', JSON.stringify([value]))
  }
}

onMounted(loadProperty)
onBeforeUnmount(() => {
  if (shareStatusTimer) clearTimeout(shareStatusTimer)
})
watch(id, loadProperty)
</script>

<style scoped>
.property-detail-page {
  min-height: 100vh;
  padding-bottom: var(--space-2xl);
  background: var(--color-bg);
}

.detail-container {
  max-width: 1240px;
}

.detail-breadcrumb {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  min-height: 32px;
  margin-bottom: var(--space-lg);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.detail-breadcrumb a {
  color: var(--color-primary);
  font-weight: 800;
}
.detail-breadcrumb span:last-child {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.state-banner {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  margin-bottom: var(--space-lg);
  padding: var(--space-md);
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  font-size: var(--fs-sm);
  line-height: 1.7;
}

.state-banner__icon {
  display: inline-flex;
  flex: 0 0 auto;
}
.state-banner--demo {
  border-color: color-mix(in srgb, var(--color-cta) 22%, transparent);
  background: var(--color-cta-light);
  color: var(--color-text-primary);
}
.state-banner--demo strong {
  display: block;
  color: var(--color-cta);
}
.state-banner--error {
  justify-content: space-between;
  background: rgba(239, 68, 68, 0.12);
  color: var(--color-error);
}
.state-banner__action {
  flex: 0 0 auto;
  padding: 0;
  background: transparent;
  color: inherit;
  font-weight: 800;
  text-decoration: underline;
}

.detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(330px, 380px);
  gap: clamp(var(--space-lg), 3vw, var(--space-2xl));
  align-items: start;
}

.detail-content {
  display: grid;
  gap: var(--space-lg);
  min-width: 0;
}
.detail-aside {
  min-width: 0;
}

.detail-aside__sticky {
  position: sticky;
  top: calc(var(--navbar-height, 72px) + var(--space-md));
  display: grid;
  gap: var(--space-md);
}

.detail-surface,
.detail-gallery {
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.detail-summary {
  padding: clamp(var(--space-lg), 3vw, var(--space-xl));
}

.detail-title-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-md);
}

.detail-title-row > div:first-child {
  min-width: 0;
}
.detail-eyebrow-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-xs);
  margin-bottom: var(--space-xs);
}
.detail-category {
  color: var(--color-cta);
  font-size: var(--fs-sm);
  font-weight: 800;
}

.detail-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.25rem 0.6rem;
  border-radius: var(--radius-full);
  background: var(--color-bg);
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  font-weight: 800;
}

.detail-badge.is-available {
  background: rgba(16, 185, 129, 0.12);
  color: var(--color-success);
}
.detail-badge.is-occupied,
.detail-badge.is-maintenance,
.detail-badge.is-locked {
  background: rgba(245, 158, 11, 0.12);
  color: var(--color-warning);
}

.detail-title {
  margin: 0;
  color: var(--color-text-primary);
  font-size: clamp(var(--fs-xl), 3vw, var(--fs-2xl));
  line-height: 1.35;
}

.detail-location {
  display: flex;
  align-items: flex-start;
  gap: var(--space-xs);
  margin: var(--space-sm) 0 0;
  color: var(--color-text-secondary);
  line-height: 1.6;
}

.detail-actions {
  display: flex;
  gap: var(--space-xs);
  flex: 0 0 auto;
}
.detail-icon-action {
  display: grid;
  place-items: center;
  width: 43px;
  height: 43px;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: 50%;
  background: var(--color-bg);
}
.detail-icon-action.saved {
  border-color: var(--color-cta);
  background: var(--color-cta-light);
}
.share-status {
  margin: var(--space-sm) 0 0;
  color: var(--color-success);
  font-size: var(--fs-sm);
  font-weight: 700;
}

.detail-price-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-md);
  margin-top: var(--space-lg);
  padding-top: var(--space-lg);
  border-top: 1px solid var(--color-border-light);
}

.detail-price {
  margin: 0;
  color: var(--color-cta);
  font-size: var(--fs-2xl);
  font-weight: 900;
}
.detail-price small {
  display: block;
  margin-bottom: 0.1rem;
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  font-weight: 700;
}
.detail-price span {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-weight: 600;
}

.rating-summary {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}
.rating-summary strong {
  color: var(--color-text-primary);
}

.detail-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-sm);
  margin-top: var(--space-lg);
}

.detail-stat {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-xs);
  min-height: 68px;
  padding: var(--space-sm);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  background: var(--color-bg);
  color: var(--color-text-primary);
}

.detail-stat > span {
  display: grid;
  min-width: 0;
  line-height: 1.3;
}
.detail-stat strong {
  font-size: var(--fs-md);
}
.detail-stat small {
  overflow: hidden;
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.detail-section {
  margin-top: var(--space-xl);
}
.detail-section h2 {
  margin: 0 0 var(--space-sm);
  color: var(--color-text-primary);
  font-size: var(--fs-lg);
}
.detail-description {
  margin: 0;
  color: var(--color-text-secondary);
  line-height: 1.9;
  white-space: pre-line;
}
.detail-pills {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm);
}
.detail-pill {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  padding: 0.5rem 0.8rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-weight: 700;
}

.text-link {
  color: var(--color-primary);
  font-size: var(--fs-sm);
  font-weight: 800;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.similar-section {
  margin-top: var(--space-2xl);
}
.section-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-md);
  margin-bottom: var(--space-lg);
}
.section-heading p {
  margin: 0 0 0.2rem;
  color: var(--color-cta);
  font-size: var(--fs-xs);
  font-weight: 800;
}
.section-heading h2 {
  margin: 0;
  color: var(--color-text-primary);
  font-size: var(--fs-xl);
}
.similar-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-lg);
}

.skeleton-panel {
  padding: var(--space-md);
}
.skeleton-detail-image {
  width: 100%;
  aspect-ratio: 16 / 9;
}
.skeleton-line {
  height: 14px;
  margin-bottom: var(--space-md);
}
.skeleton-line--wide {
  width: 80%;
}
.skeleton-line--short {
  width: 45%;
}

.mobile-booking-dock {
  display: none;
}

@media (max-width: 980px) {
  .detail-grid {
    grid-template-columns: minmax(0, 1fr) minmax(300px, 340px);
    gap: var(--space-lg);
  }
}

@media (max-width: 820px) {
  .detail-grid {
    grid-template-columns: 1fr;
  }
  .detail-aside__sticky {
    position: static;
  }
  .similar-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .property-detail-page {
    padding-bottom: calc(92px + env(safe-area-inset-bottom));
  }
  .detail-breadcrumb {
    margin-bottom: var(--space-sm);
  }
  .state-banner {
    align-items: flex-start;
  }
  .detail-grid,
  .detail-content {
    gap: var(--space-md);
  }
  .detail-gallery,
  .detail-surface {
    border-radius: var(--radius-md);
  }
  .detail-summary {
    padding: var(--space-lg);
  }
  .detail-title-row {
    gap: var(--space-sm);
  }
  .detail-actions {
    flex-direction: column;
  }
  .detail-icon-action {
    width: 40px;
    height: 40px;
  }
  .detail-price-row {
    align-items: flex-start;
    flex-direction: column;
  }
  .detail-stats {
    gap: var(--space-xs);
  }
  .detail-stat {
    min-height: 82px;
    padding: var(--space-xs);
    flex-direction: column;
    text-align: center;
  }
  .detail-stat small {
    font-size: 0.67rem;
  }
  .similar-grid {
    grid-template-columns: 1fr;
  }

  .mobile-booking-dock {
    position: fixed;
    inset-inline: var(--space-sm);
    bottom: max(var(--space-sm), env(safe-area-inset-bottom));
    z-index: 980;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-sm);
    padding: var(--space-sm);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    background: color-mix(in srgb, var(--color-surface) 94%, transparent);
    box-shadow: var(--shadow-lg);
    backdrop-filter: blur(14px);
  }
  .mobile-booking-dock__price {
    display: grid;
    min-width: 0;
  }
  .mobile-booking-dock small {
    color: var(--color-text-secondary);
    font-size: var(--fs-xs);
  }
  .mobile-booking-dock strong {
    color: var(--color-cta);
    font-size: var(--fs-sm);
    white-space: nowrap;
  }
  .mobile-booking-dock strong span {
    color: var(--color-text-secondary);
    font-size: var(--fs-xs);
    font-weight: 600;
  }
  .mobile-booking-dock .btn {
    min-height: 44px;
    padding: 0.65rem 0.9rem;
    white-space: nowrap;
  }
}
</style>
