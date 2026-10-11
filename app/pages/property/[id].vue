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
            <section class="detail-gallery" :aria-label="$t('property.gallery')">
              <div class="gallery-stage">
                <button
                  type="button"
                  class="gallery-open"
                  :aria-label="$t('property.open_gallery')"
                  @click="openGallery"
                >
                  <img
                    :src="selectedImage"
                    :alt="property.name"
                    class="detail-image"
                    :class="{ 'detail-image-default': isDefaultImage }"
                    @error="useFallbackImage"
                  />
                </button>

                <span v-if="isDemo" class="gallery-demo-badge">{{ $t('property.demo_badge') }}</span>
                <span class="gallery-counter" dir="ltr">
                  {{ selectedImageIndex + 1 }} / {{ galleryImages.length }}
                </span>

                <template v-if="galleryImages.length > 1">
                  <button
                    type="button"
                    class="gallery-control gallery-control--previous"
                    :aria-label="$t('property.previous_image')"
                    @click="previousImage"
                  >
                    <span aria-hidden="true">‹</span>
                  </button>
                  <button
                    type="button"
                    class="gallery-control gallery-control--next"
                    :aria-label="$t('property.next_image')"
                    @click="nextImage"
                  >
                    <span aria-hidden="true">›</span>
                  </button>
                </template>
              </div>

              <div v-if="galleryImages.length > 1" class="detail-thumbs">
                <button
                  v-for="(image, imageIndex) in galleryImages"
                  :key="`${image}-${imageIndex}`"
                  type="button"
                  class="detail-thumb"
                  :class="{ active: selectedImageIndex === imageIndex }"
                  :aria-label="$t('property.show_image', { number: imageIndex + 1 })"
                  :aria-current="selectedImageIndex === imageIndex ? 'true' : undefined"
                  @click="selectImage(imageIndex)"
                >
                  <img :src="image" :alt="''" loading="lazy" @error="useFallbackImage" />
                </button>
              </div>
            </section>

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

            <div class="information-grid">
              <section class="detail-surface info-card">
                <div class="info-card__heading">
                  <span class="info-card__icon"><MaskanIcon name="map" size="24px" /></span>
                  <div>
                    <h2>{{ $t('property.approx_location_title') }}</h2>
                    <p>
                      <bdi>{{ approximateLocation }}</bdi>
                    </p>
                  </div>
                </div>
                <div class="map-placeholder" aria-hidden="true">
                  <span class="map-pin"><MaskanIcon name="location" mode="dark" size="24px" /></span>
                </div>
                <p class="info-card__note">{{ $t('property.approx_location_desc') }}</p>
                <a class="text-link" :href="mapSearchHref" target="_blank" rel="noopener">
                  {{ $t('property.open_in_maps') }}
                </a>
              </section>

              <section class="detail-surface info-card">
                <div class="info-card__heading">
                  <span class="info-card__icon"><MaskanIcon name="document" size="24px" /></span>
                  <div>
                    <h2>{{ $t('property.policies_title') }}</h2>
                    <p>{{ $t('property.policies_intro') }}</p>
                  </div>
                </div>
                <ul class="policy-list">
                  <li><MaskanIcon name="check" size="18px" />{{ $t('property.policy_request') }}</li>
                  <li><MaskanIcon name="check" size="18px" />{{ $t('property.policy_confirmation') }}</li>
                  <li><MaskanIcon name="wallet" size="18px" />{{ $t('property.fees_disclosure') }}</li>
                  <li><MaskanIcon name="document" size="18px" />{{ $t('property.bills_disclosure') }}</li>
                </ul>
              </section>
            </div>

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

              <section class="detail-surface host-card">
                <div class="host-card__header">
                  <span class="host-avatar"><MaskanIcon name="owner" mode="dark" size="25px" /></span>
                  <div>
                    <p>{{ $t('property.host_title') }}</p>
                    <h2>
                      {{
                        isDemo ? $t('property.demo_host') : hostContext?.name || $t('property.host_name_unavailable')
                      }}
                    </h2>
                  </div>
                </div>
                <p v-if="isDemo" class="host-verification">
                  <MaskanIcon name="shield" size="19px" />
                  {{ $t('property.demo_host') }}
                </p>
                <p v-else-if="hostContext?.verified" class="host-verification is-verified">
                  <MaskanIcon name="shield" size="19px" />
                  {{ $t('property.verified_host') }}
                </p>
                <p v-else class="host-verification">
                  <MaskanIcon name="shield" size="19px" />
                  {{ $t('property.verification_unavailable') }}
                </p>
                <p v-if="hostMemberSince && !isDemo" class="host-since">
                  {{ $t('property.host_since', { year: hostMemberSince }) }}
                </p>

                <div class="contact-actions">
                  <template v-if="!isDemo">
                    <a v-if="phoneHref" class="btn btn-secondary" :href="phoneHref">
                      <MaskanIcon name="phone" size="19px" />
                      {{ $t('property.call_host') }}
                    </a>
                    <a v-if="whatsappHref" class="btn btn-ghost" :href="whatsappHref" target="_blank" rel="noopener">
                      <MaskanIcon name="chat" size="19px" />
                      {{ $t('property.whatsapp_host') }}
                    </a>
                  </template>
                  <button v-else type="button" class="btn btn-secondary" disabled>
                    {{ $t('property.contact_disabled_demo') }}
                  </button>
                </div>

                <a class="report-link" :href="reportHref">
                  <MaskanIcon name="support" size="17px" />
                  {{ $t('property.report_listing') }}
                </a>
              </section>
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

    <Teleport to="body">
      <div
        v-if="galleryOpen"
        ref="lightboxDialog"
        class="lightbox"
        role="dialog"
        aria-modal="true"
        :aria-label="$t('property.gallery')"
        tabindex="-1"
        @click.self="closeGallery"
      >
        <button
          ref="lightboxClose"
          type="button"
          class="lightbox-close"
          :aria-label="$t('property.close_gallery')"
          @click="closeGallery"
        >
          <span aria-hidden="true">×</span>
        </button>
        <img :src="selectedImage" :alt="property?.name || ''" @error="useFallbackImage" />
        <span class="lightbox-counter" dir="ltr">{{ selectedImageIndex + 1 }} / {{ galleryImages.length }}</span>
        <template v-if="galleryImages.length > 1">
          <button
            type="button"
            class="lightbox-control lightbox-control--previous"
            :aria-label="$t('property.previous_image')"
            @click="previousImage"
          >
            <span aria-hidden="true">‹</span>
          </button>
          <button
            type="button"
            class="lightbox-control lightbox-control--next"
            :aria-label="$t('property.next_image')"
            @click="nextImage"
          >
            <span aria-hidden="true">›</span>
          </button>
        </template>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import type { Property } from '~/types'
import { defaultPropertyImages, getDemoProperties, getDemoPropertyById, isDemoProperty } from '~/utils/demoProperties'

definePageMeta({ layout: 'default' })

interface HostContext {
  name: string
  verified: boolean
  memberSince: string | null
}

const route = useRoute()
const localePath = useLocalePath()
const { locale, t } = useI18n()
const { formatPrice } = useUtils()
const { getAuthHeaders } = useAuth()
const { fetchPropertyById, toggleFavorite, isLoading, error, usingFallback } = useProperties()

const id = computed(() => String(route.params.id || ''))
const property = ref<Property | null>(import.meta.dev ? getDemoPropertyById(id.value) : null)
const selectedImage = ref(property.value?.images?.[0] || '')
const selectedUnitId = ref(property.value?.unitId || '')
const bookingUnits = ref<any[]>([])
const hostContext = ref<HostContext | null>(null)
const similarProperties = ref<Property[]>([])
const hasAttemptedLoad = ref(false)
const bookingSection = ref<HTMLElement | null>(null)
const reviewListRef = ref<any>(null)
const galleryOpen = ref(false)
const lightboxDialog = ref<HTMLElement | null>(null)
const lightboxClose = ref<HTMLButtonElement | null>(null)
const shareStatus = ref('')
let activeLoad = 0
let shareStatusTimer: ReturnType<typeof setTimeout> | null = null
let previousBodyOverflow = ''
let galleryTrigger: HTMLElement | null = null

useHead({
  title: () => (property.value ? `${property.value.name} — ${t('app.name')}` : t('app.name')),
  meta: [
    {
      name: 'description',
      content: () => property.value?.description || t('property.page_description'),
    },
  ],
})

const galleryImages = computed<string[]>(() => {
  if (!property.value) return [defaultPropertyImages.residential]
  const fallback = defaultPropertyImages[property.value.category] || defaultPropertyImages.residential
  const images = (property.value.images || []).filter(Boolean)
  return images.length ? [...new Set(images)] : [fallback]
})
const selectedImageIndex = computed(() => {
  const index = galleryImages.value.indexOf(selectedImage.value)
  return index >= 0 ? index : 0
})
const mainImage = computed<string>(() => galleryImages.value[0] || defaultPropertyImages.residential)
const isDefaultImage = computed(() =>
  Object.values(defaultPropertyImages).includes(selectedImage.value || mainImage.value),
)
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
const approximateLocation = computed(() => {
  if (!property.value) return ''
  const location = property.value.location as any
  if (typeof location === 'string') return location
  return [location.district, location.city].filter(Boolean).join(locale.value === 'ar' ? '، ' : ', ')
})
const mapSearchHref = computed(
  () => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(approximateLocation.value)}`,
)
const priceLabelKey = computed(() => {
  const label = property.value?.priceLabel || 'per_month'
  return label.startsWith('property.') ? label : `property.${label}`
})
const phoneHref = computed(() => {
  if (isDemo.value) return ''
  const phone = property.value?.contactPhone
  return phone ? `tel:${phone}` : ''
})
const whatsappHref = computed(() => {
  if (isDemo.value) return ''
  const phone = property.value?.contactPhone?.replace(/[^0-9]/g, '')
  return phone ? `https://wa.me/${phone}` : ''
})
const hostMemberSince = computed(() => {
  if (!hostContext.value?.memberSince) return ''
  const date = new Date(hostContext.value.memberSince)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(locale.value === 'ar' ? 'ar-JO' : 'en-GB', {
    year: 'numeric',
  }).format(date)
})
const reportHref = computed(() => {
  const pageUrl = import.meta.client ? window.location.href : `/property/${id.value}`
  const subject = t('property.report_email_subject', { property: property.value?.name || id.value })
  const body = t('property.report_email_body', { url: pageUrl })
  return `mailto:support@maskan.app?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
})
const similarBrowsePath = computed(() => localePath(`/properties/${property.value?.category || 'residential'}`))

async function loadProperty() {
  const loadId = ++activeLoad
  hasAttemptedLoad.value = false
  const result = await fetchPropertyById(id.value)
  if (loadId !== activeLoad) return

  property.value = result || (import.meta.dev ? getDemoPropertyById(id.value) : null)
  selectedImage.value = property.value?.images?.[0] || mainImage.value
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

function selectImage(index: number) {
  selectedImage.value = galleryImages.value[index] || mainImage.value
}

function previousImage() {
  const nextIndex = (selectedImageIndex.value - 1 + galleryImages.value.length) % galleryImages.value.length
  selectImage(nextIndex)
}

function nextImage() {
  const nextIndex = (selectedImageIndex.value + 1) % galleryImages.value.length
  selectImage(nextIndex)
}

function useFallbackImage(event: Event) {
  const image = event.currentTarget as HTMLImageElement
  const fallback = property.value ? defaultPropertyImages[property.value.category] : defaultPropertyImages.residential
  if (image.src.endsWith(fallback)) return
  image.src = fallback
}

async function openGallery(event?: Event) {
  if (!import.meta.client) return
  galleryTrigger = (event?.currentTarget as HTMLElement | null) || (document.activeElement as HTMLElement)
  previousBodyOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  galleryOpen.value = true
  await nextTick()
  lightboxClose.value?.focus()
}

function closeGallery() {
  if (!import.meta.client) return
  galleryOpen.value = false
  document.body.style.overflow = previousBodyOverflow
  nextTick(() => galleryTrigger?.focus())
}

function onGalleryKeydown(event: KeyboardEvent) {
  if (!galleryOpen.value) return
  if (event.key === 'Escape') {
    event.preventDefault()
    closeGallery()
    return
  }
  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    previousImage()
    return
  }
  if (event.key === 'ArrowRight') {
    event.preventDefault()
    nextImage()
    return
  }
  if (event.key !== 'Tab' || !lightboxDialog.value) return

  const focusable = Array.from(
    lightboxDialog.value.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
    ),
  )
  if (!focusable.length) {
    event.preventDefault()
    lightboxDialog.value.focus()
    return
  }

  const first = focusable[0]!
  const last = focusable[focusable.length - 1]!
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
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

onMounted(() => {
  document.addEventListener('keydown', onGalleryKeydown)
  loadProperty()
})
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onGalleryKeydown)
  if (shareStatusTimer) clearTimeout(shareStatusTimer)
  if (galleryOpen.value) document.body.style.overflow = previousBodyOverflow
})
watch(id, loadProperty)
watch(property, () => {
  selectedImage.value = property.value?.images?.[0] || mainImage.value
})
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

.gallery-stage {
  position: relative;
  overflow: hidden;
  background: #e7edf4;
}
[data-theme='dark'] .gallery-stage {
  background: #111a26;
}

.gallery-open {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: zoom-in;
}

.detail-image {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  transition: transform 220ms ease;
}

.gallery-open:hover .detail-image {
  transform: scale(1.015);
}
.detail-image-default {
  object-fit: cover;
}

.gallery-counter,
.gallery-demo-badge {
  position: absolute;
  bottom: var(--space-md);
  z-index: 2;
  padding: 0.3rem 0.65rem;
  border-radius: var(--radius-full);
  background: rgba(7, 18, 33, 0.78);
  color: #fff;
  font-size: var(--fs-xs);
  font-weight: 800;
  backdrop-filter: blur(8px);
}

.gallery-counter {
  inset-inline-end: var(--space-md);
}
.gallery-demo-badge {
  inset-inline-start: var(--space-md);
  background: rgba(192, 71, 28, 0.92);
}

.gallery-control,
.lightbox-control {
  position: absolute;
  top: 50%;
  z-index: 3;
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: 50%;
  background: rgba(7, 18, 33, 0.72);
  color: #fff;
  font-size: 30px;
  line-height: 1;
  transform: translateY(-50%);
  backdrop-filter: blur(8px);
}

.gallery-control--previous,
.lightbox-control--previous {
  inset-inline-start: var(--space-md);
}
.gallery-control--next,
.lightbox-control--next {
  inset-inline-end: var(--space-md);
}

.detail-thumbs {
  display: flex;
  gap: var(--space-sm);
  overflow-x: auto;
  padding: var(--space-sm);
  scrollbar-width: thin;
  scroll-snap-type: inline proximity;
}

.detail-thumb {
  flex: 0 0 96px;
  overflow: hidden;
  padding: 0;
  border: 2px solid transparent;
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  opacity: 0.72;
  scroll-snap-align: start;
}

.detail-thumb.active {
  border-color: var(--color-cta);
  opacity: 1;
}
.detail-thumb img {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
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
.detail-section h2,
.info-card h2 {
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

.information-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-lg);
}
.info-card {
  padding: var(--space-lg);
}
.info-card__heading {
  display: flex;
  align-items: flex-start;
  gap: var(--space-sm);
}
.info-card__heading h2 {
  margin-bottom: 0.15rem;
}
.info-card__heading p {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: 1.6;
}
.info-card__icon {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 42px;
  height: 42px;
  border-radius: var(--radius-md);
  background: var(--color-cta-light);
}

.map-placeholder {
  position: relative;
  min-height: 145px;
  margin: var(--space-md) 0;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: #e7edf1;
  background-image:
    linear-gradient(
      35deg,
      transparent 46%,
      rgba(255, 255, 255, 0.9) 47%,
      rgba(255, 255, 255, 0.9) 52%,
      transparent 53%
    ),
    linear-gradient(
      120deg,
      transparent 44%,
      rgba(168, 187, 201, 0.7) 45%,
      rgba(168, 187, 201, 0.7) 49%,
      transparent 50%
    );
  background-size:
    90px 70px,
    120px 95px;
}
[data-theme='dark'] .map-placeholder {
  background-color: #182432;
  background-image:
    linear-gradient(35deg, transparent 46%, rgba(49, 68, 87, 0.8) 47%, rgba(49, 68, 87, 0.8) 52%, transparent 53%),
    linear-gradient(120deg, transparent 44%, rgba(22, 37, 52, 0.9) 45%, rgba(22, 37, 52, 0.9) 49%, transparent 50%);
}
.map-pin {
  position: absolute;
  inset: 50% auto auto 50%;
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border: 5px solid rgba(255, 255, 255, 0.8);
  border-radius: 50%;
  background: var(--color-cta);
  box-shadow: var(--shadow-md);
  transform: translate(-50%, -50%);
}
.info-card__note {
  margin: 0 0 var(--space-xs);
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: 1.6;
}
.text-link {
  color: var(--color-primary);
  font-size: var(--fs-sm);
  font-weight: 800;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.policy-list {
  display: grid;
  gap: var(--space-sm);
  margin: var(--space-lg) 0 0;
  padding: 0;
  list-style: none;
}
.policy-list li {
  display: flex;
  align-items: flex-start;
  gap: var(--space-xs);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: 1.7;
}

.host-card {
  padding: var(--space-lg);
}
.host-card__header {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}
.host-avatar {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: var(--color-primary);
}
.host-card__header p {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}
.host-card__header h2 {
  margin: 0.1rem 0 0;
  color: var(--color-text-primary);
  font-size: var(--fs-md);
}
.host-verification {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  margin: var(--space-md) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-weight: 700;
}
.host-verification.is-verified {
  color: var(--color-success);
}
.host-since {
  margin: var(--space-xs) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}
.contact-actions {
  display: grid;
  gap: var(--space-xs);
  margin-top: var(--space-md);
}
.contact-actions .btn {
  width: 100%;
}
.report-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-xs);
  width: 100%;
  margin-top: var(--space-md);
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  font-weight: 700;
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

.lightbox {
  position: fixed;
  inset: 0;
  z-index: 1300;
  display: grid;
  place-items: center;
  padding: clamp(var(--space-md), 5vw, var(--space-2xl));
  background: rgba(2, 8, 17, 0.94);
  backdrop-filter: blur(10px);
}
.lightbox > img {
  display: block;
  max-width: min(1180px, 100%);
  max-height: calc(100vh - 6rem);
  border-radius: var(--radius-md);
  object-fit: contain;
}
.lightbox-close {
  position: absolute;
  inset-block-start: max(var(--space-md), env(safe-area-inset-top));
  inset-inline-end: var(--space-md);
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  font-size: 30px;
}
.lightbox-counter {
  position: absolute;
  inset-block-end: max(var(--space-md), env(safe-area-inset-bottom));
  padding: 0.35rem 0.75rem;
  border-radius: var(--radius-full);
  background: rgba(0, 0, 0, 0.65);
  color: #fff;
  font-size: var(--fs-sm);
  font-weight: 800;
}

@media (max-width: 980px) {
  .detail-grid {
    grid-template-columns: minmax(0, 1fr) minmax(300px, 340px);
    gap: var(--space-lg);
  }
  .information-grid {
    grid-template-columns: 1fr;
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
  .detail-image {
    aspect-ratio: 4 / 3;
  }
  .gallery-control {
    width: 38px;
    height: 38px;
  }
  .detail-thumbs {
    padding: var(--space-xs);
  }
  .detail-thumb {
    flex-basis: 76px;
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
  .info-card {
    padding: var(--space-md);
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
  .lightbox-control {
    width: 40px;
    height: 40px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .detail-image {
    transition: none;
  }
}
</style>
