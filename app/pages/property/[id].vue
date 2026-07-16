<template>
  <div class="property-detail-page">
    <div class="container">
      <NuxtLink :to="localePath('/home')" class="detail-back">
        {{ $t('common.back') }}
      </NuxtLink>

      <div v-if="usingFallback" class="state-banner state-banner--info">
        {{ $t('property.fallback_notice') }}
      </div>

      <div v-if="error" class="state-banner state-banner--error">
        <span>{{ error }}</span>
        <button class="state-banner__action" type="button" @click="loadProperty">
          {{ $t('common.retry') }}
        </button>
      </div>

      <div v-if="isLoading && !property" class="detail-layout">
        <section class="detail-gallery skeleton-panel">
          <div class="skeleton skeleton-detail-image"></div>
        </section>
        <section class="detail-panel skeleton-panel">
          <div class="skeleton skeleton-line skeleton-line--wide"></div>
          <div class="skeleton skeleton-line"></div>
          <div class="skeleton skeleton-line skeleton-line--short"></div>
        </section>
      </div>

      <div v-if="property" class="detail-layout">
        <section class="detail-gallery">
          <img
            :src="selectedImage"
            :alt="property.name"
            class="detail-image"
            :class="{ 'detail-image-default': isDefaultImage }"
          >
          <div v-if="galleryImages.length > 1" class="detail-thumbs" :aria-label="$t('property.gallery')">
            <button
              v-for="image in galleryImages"
              :key="image"
              type="button"
              class="detail-thumb"
              :class="{ active: selectedImage === image }"
              @click="selectedImage = image"
            >
              <img :src="image" :alt="property.name" loading="lazy">
            </button>
          </div>
        </section>

        <section class="detail-panel">
          <div class="detail-title-row">
            <div>
              <p class="detail-category">{{ $t(`categories.${property.category}`) }}</p>
              <h1 class="detail-title">{{ property.name }}</h1>
            </div>
            <button
              class="property-card-fav detail-fav"
              :class="{ saved: property.saved }"
              type="button"
              :aria-pressed="property.saved"
              :aria-label="property.saved ? $t('property.remove_from_favorites') : $t('property.add_to_favorites')"
              @click="handleFavorite"
            >
              <MaskanIcon name="heart" size="22px" />
            </button>
          </div>

          <p class="property-card-location detail-location">
            <MaskanIcon name="location" size="20px" />
            {{ locationText }}
          </p>

          <p class="property-card-price detail-price">
            {{ formatPrice(property.price) }}
            <span>{{ $t(priceLabelKey) }}</span>
          </p>

          <div class="detail-badges">
            <span class="detail-badge" :class="`is-${property.availability || 'unknown'}`">
              {{ $t(`property.${property.availability || 'unknown'}`) }}
            </span>
            <span class="detail-badge">
              <MaskanIcon name="review" size="18px" />
              <template v-if="property.rating">
                {{ property.rating.toFixed(1) }} · {{ property.reviewCount || 0 }} {{ $t('property.reviews') }}
              </template>
              <template v-else>{{ $t('reviews.no_ratings') }}</template>
            </span>
          </div>

          <p v-if="property.description" class="detail-description">
            {{ property.description }}
          </p>

          <div class="detail-stats">
            <div class="detail-stat">
              <MaskanIcon name="bed" size="24px" />
              <span><strong>{{ property.bedrooms || '-' }}</strong><small>{{ $t('property.bedrooms') }}</small></span>
            </div>
            <div class="detail-stat">
              <MaskanIcon name="home" size="24px" />
              <span><strong>{{ property.bathrooms || '-' }}</strong><small>{{ $t('property.bathrooms') }}</small></span>
            </div>
            <div class="detail-stat">
              <MaskanIcon name="stats" size="24px" />
              <span><strong>{{ property.area || '-' }}</strong><small>{{ $t('property.area_unit') }}</small></span>
            </div>
          </div>

          <div v-if="property.rentalTypes?.length" class="detail-section">
            <h2>{{ $t('property.rental_types') }}</h2>
            <div class="detail-pills">
              <span v-for="type in property.rentalTypes" :key="type" class="detail-pill">
                {{ rentalTypeLabel(type) }}
              </span>
            </div>
          </div>

          <div v-if="property.amenities?.length" class="detail-section">
            <h2>{{ $t('property.amenities') }}</h2>
            <div class="detail-pills">
              <span v-for="amenity in property.amenities" :key="amenity" class="detail-pill">
                <MaskanIcon :name="amenity" size="18px" />
                {{ amenityLabel(amenity) }}
              </span>
            </div>
          </div>

          <div ref="bookingSection" class="booking-section">
            <BookingPanel :property="property" @booked="onBooked" />
          </div>

          <div class="detail-cta">
            <a v-if="phoneHref" class="btn btn-primary" :href="phoneHref">
              <MaskanIcon name="phone" mode="dark" size="20px" />
              {{ $t('property.call_host') }}
            </a>
            <a v-if="whatsappHref" class="btn btn-secondary" :href="whatsappHref" target="_blank" rel="noopener">
              <MaskanIcon name="chat" size="20px" />
              {{ $t('property.whatsapp_host') }}
            </a>
          </div>
        </section>
      </div>

      <div v-else class="empty-state">
        <div class="empty-icon">
          <MaskanIcon name="home" size="64px" />
        </div>
        <h2 class="empty-title">{{ $t('property.no_results') }}</h2>
      </div>

      <ReviewList v-if="property" ref="reviewListRef" :property-id="property.id" />
      <ReviewForm v-if="property" :property-id="property.id" @submitted="onReviewSubmitted" />
    </div>

    <div v-if="property && property.availability === 'available'" class="mobile-booking-bar">
      <div>
        <small>{{ $t('property.price') }}</small>
        <strong>{{ formatPrice(property.price) }} <span>{{ $t(priceLabelKey) }}</span></strong>
      </div>
      <button type="button" class="btn btn-primary" @click="scrollToBooking">
        {{ $t('booking.book_now') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Property } from '~/types'
import { defaultPropertyImages, getDemoPropertyById } from '~/utils/demoProperties'

definePageMeta({
  layout: 'default',
})

const route = useRoute()
const localePath = useLocalePath()
const { locale, t } = useI18n()
const { formatPrice } = useUtils()
const { fetchPropertyById, toggleFavorite, isLoading, error, usingFallback } = useProperties()

const id = computed(() => String(route.params.id || ''))
const property = ref<Property | null>(import.meta.dev ? getDemoPropertyById(id.value) : null)
const selectedImage = ref(property.value?.images?.[0] || '')
const bookingSection = ref<HTMLElement | null>(null)

useHead({
  title: () => property.value ? `${property.value.name} — ${t('app.name')}` : t('app.name'),
})

const galleryImages = computed<string[]>(() => {
  if (!property.value) return [defaultPropertyImages.residential]
  const fallback = defaultPropertyImages[property.value.category] || defaultPropertyImages.residential
  return property.value.images?.length ? property.value.images : [fallback]
})

const mainImage = computed(() => galleryImages.value[0])
const isDefaultImage = computed(() => Object.values(defaultPropertyImages).includes(selectedImage.value || mainImage.value))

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

async function loadProperty() {
  const result = await fetchPropertyById(id.value)
  property.value = result || (import.meta.dev ? getDemoPropertyById(id.value) : null)
  selectedImage.value = property.value?.images?.[0] || mainImage.value
  rememberProperty(property.value)
}

async function handleFavorite() {
  if (!property.value) return

  const updated = await toggleFavorite(property.value.id, property.value.saved)
  if (updated !== null) {
    property.value.saved = updated
  }
}

onMounted(loadProperty)
watch(id, loadProperty)

watch(property, () => {
  selectedImage.value = property.value?.images?.[0] || mainImage.value
})

const phoneHref = computed(() => {
  const phone = property.value?.contactPhone
  return phone ? `tel:${phone}` : ''
})

const whatsappHref = computed(() => {
  const phone = property.value?.contactPhone?.replace(/[^0-9]/g, '')
  return phone ? `https://wa.me/${phone}` : ''
})

function rentalTypeLabel(type: string) {
  const map: Record<string, string> = {
    daily: t('property.per_day').replace('/', ''),
    weekly: t('property.per_week').replace('/', ''),
    monthly: t('property.per_month').replace('/', ''),
    yearly: t('property.per_year').replace('/', ''),
  }
  return map[type] || type
}

function onBooked(_bookingId: string) {
  // Reload to reflect the new locked/occupied state
  loadProperty()
}

const reviewListRef = ref<any>(null)
function onReviewSubmitted() {
  reviewListRef.value?.refresh?.()
  loadProperty()
}

function amenityLabel(amenity: string) {
  const labels: Record<string, string> = {
    wifi: t('property.amenity_wifi'),
    parking: t('property.amenity_parking'),
    ac: t('property.amenity_ac'),
    elevator: t('property.amenity_elevator'),
  }
  return labels[amenity] || amenity
}

function scrollToBooking() {
  bookingSection.value?.scrollIntoView({ behavior: 'smooth', block: 'center' })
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
</script>

<style scoped>
.property-detail-page {
  min-height: 100vh;
  background: var(--color-bg);
}

.detail-back {
  display: inline-flex;
  margin-bottom: var(--space-lg);
  font-weight: 700;
  color: var(--color-primary);
}

.detail-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(320px, 0.75fr);
  gap: var(--space-xl);
  align-items: start;
}

.detail-gallery,
.detail-panel {
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  overflow: hidden;
}

.detail-image {
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
}

.detail-thumbs {
  display: flex;
  gap: var(--space-sm);
  overflow-x: auto;
  padding: var(--space-md);
}

.detail-thumb {
  flex: 0 0 92px;
  overflow: hidden;
  border: 2px solid transparent;
  border-radius: var(--radius-sm);
  background: var(--color-bg);
}

.detail-thumb.active {
  border-color: var(--color-cta);
}

.detail-thumb img {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
}

.detail-image-default {
  object-fit: contain;
  background: #EAF1FB;
}

[data-theme="dark"] .detail-image-default {
  background: #1E1E1E;
}

.detail-panel {
  padding: var(--space-xl);
}

.detail-title-row {
  display: flex;
  justify-content: space-between;
  gap: var(--space-md);
  align-items: flex-start;
}

.detail-category {
  color: var(--color-cta);
  font-weight: 800;
  font-size: var(--fs-sm);
  margin-bottom: var(--space-xs);
}

.detail-title {
  color: var(--color-text-primary);
  font-size: var(--fs-2xl);
  line-height: 1.35;
}

.detail-fav {
  position: static;
  flex: 0 0 auto;
}

.detail-location {
  margin-top: var(--space-md);
}

.detail-price {
  margin-top: var(--space-lg);
  font-size: var(--fs-2xl);
}

.detail-badges {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm);
  margin-top: var(--space-md);
}

.detail-badge {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  border-radius: var(--radius-full);
  background: var(--color-bg);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-weight: 700;
  padding: 0.35rem 0.75rem;
}

.detail-badge.is-available {
  color: var(--color-success);
  background: rgba(16, 185, 129, 0.12);
}

.detail-badge.is-occupied,
.detail-badge.is-maintenance,
.detail-badge.is-locked {
  color: var(--color-warning);
  background: rgba(245, 158, 11, 0.12);
}

.detail-description {
  color: var(--color-text-secondary);
  margin-top: var(--space-lg);
  line-height: 1.9;
}

.detail-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-sm);
  margin-top: var(--space-xl);
}

.detail-stat {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-xs);
  min-height: 64px;
  background: var(--color-bg);
  border-radius: var(--radius-md);
  color: var(--color-text-primary);
  font-weight: 700;
}

.detail-stat > span {
  display: grid;
  line-height: 1.25;
}

.detail-stat strong { font-size: var(--fs-md); }
.detail-stat small { color: var(--color-text-secondary); font-size: var(--fs-xs); font-weight: 600; }

.detail-section {
  margin-top: var(--space-xl);
}

.detail-section h2 {
  color: var(--color-text-primary);
  font-size: var(--fs-md);
  margin-bottom: var(--space-sm);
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
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  color: var(--color-text-secondary);
  padding: 0.45rem 0.8rem;
  font-size: var(--fs-sm);
  font-weight: 700;
}

.detail-cta {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-sm);
  margin-top: var(--space-xl);
}

.booking-section { margin-top: var(--space-xl); scroll-margin-top: calc(var(--navbar-height) + var(--space-lg)); }
.mobile-booking-bar { display: none; }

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
.skeleton-panel { padding: var(--space-md); }
.skeleton-detail-image { width: 100%; aspect-ratio: 16 / 10; }
.skeleton-line { height: 14px; margin-bottom: var(--space-md); }
.skeleton-line--wide { width: 80%; }
.skeleton-line--short { width: 45%; }

@media (max-width: 900px) {
  .detail-layout {
    grid-template-columns: 1fr;
  }

  .detail-cta {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 600px) {
  .property-detail-page { padding-bottom: 92px; }

  .detail-panel {
    padding: var(--space-lg);
  }

  .detail-title {
    font-size: var(--fs-xl);
  }

  .detail-stats { grid-template-columns: repeat(3, 1fr); }
  .detail-stat { min-height: 74px; padding: var(--space-xs); flex-direction: column; text-align: center; }
  .detail-stat .maskan-icon { width: 20px; height: 20px; }

  .mobile-booking-bar {
    position: fixed;
    left: var(--space-md);
    right: var(--space-md);
    bottom: calc(78px + var(--space-xl));
    z-index: 990;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-sm);
    padding: var(--space-sm);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    background: color-mix(in srgb, var(--color-surface) 94%, transparent);
    box-shadow: var(--shadow-lg);
    backdrop-filter: blur(12px);
  }

  .mobile-booking-bar > div { display: grid; min-width: 0; }
  .mobile-booking-bar small { color: var(--color-text-secondary); font-size: var(--fs-xs); }
  .mobile-booking-bar strong { color: var(--color-cta); font-size: var(--fs-sm); white-space: nowrap; }
  .mobile-booking-bar strong span { color: var(--color-text-tertiary); font-size: var(--fs-xs); font-weight: 500; }
  .mobile-booking-bar .btn { padding: 0.65rem 1rem; white-space: nowrap; }

  .state-banner {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
