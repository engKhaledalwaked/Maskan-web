<template>
  <article class="property-card property-card--photo-first">
    <NuxtLink :to="propertyPath" class="property-card-link" :aria-label="property.name">
      <div class="property-card-image-wrapper">
        <img
          :src="imageSrc"
          :alt="property.name"
          class="property-card-image"
          :class="{ 'property-card-image-default': isDefaultImage }"
          loading="lazy"
          decoding="async"
          @error="useFallbackImage"
        >

        <div v-if="highlightLevel || isDemo" class="property-card-labels">
          <span
            v-if="highlightLevel"
            class="property-card-badge is-featured"
            :class="`is-${highlightLevel}`"
          >
            <MaskanIcon name="tag" mode="dark" size="14px" />
            {{ $t(highlightLabelKey) }}
          </span>
          <span v-if="isDemo" class="property-card-badge is-demo">
            {{ $t('property.demo_listing') }}
          </span>
        </div>

        <span
          v-if="property.availability && property.availability !== 'unknown'"
          class="property-card-availability image-availability"
          :class="`is-${property.availability}`"
        >
          {{ $t(`property.${property.availability}`) }}
        </span>
      </div>

      <div class="property-card-body">
        <div class="property-card-heading">
          <h3 class="property-card-title"><bdi>{{ property.name }}</bdi></h3>
          <span v-if="property.rating" class="property-card-rating" :aria-label="$t('property.rating')">
            <MaskanIcon name="review" size="15px" />
            <bdi>{{ property.rating.toFixed(1) }}</bdi>
            <span v-if="property.reviewCount" class="review-count">({{ property.reviewCount }})</span>
          </span>
        </div>

        <p class="property-card-location">
          <MaskanIcon name="location" size="17px" />
          <span class="location-parts">
            <bdi v-for="(part, index) in locationParts" :key="`${part}-${index}`">{{ part }}</bdi>
          </span>
        </p>

        <div class="property-card-footer">
          <div v-if="hasSpecs" class="property-card-specs" :aria-label="$t('property.details')">
            <span v-if="property.bedrooms">
              <MaskanIcon name="bed" size="16px" />
              <bdi>{{ property.bedrooms }}</bdi> {{ $t('property.bedrooms_short') }}
            </span>
            <span v-if="property.area">
              <MaskanIcon name="stats" size="16px" />
              <bdi>{{ property.area }} {{ $t('property.area_unit') }}</bdi>
            </span>
          </div>

          <p class="property-card-price">
            <bdi>{{ formatPrice(property.price) }}</bdi>
            <span>{{ $t(priceLabelKey) }}</span>
          </p>
        </div>
      </div>
    </NuxtLink>

    <button
      class="property-card-fav"
      :class="{ saved: property.saved }"
      type="button"
      :aria-pressed="property.saved"
      :aria-label="property.saved ? $t('property.remove_from_favorites') : $t('property.add_to_favorites')"
      @click="$emit('toggle-favorite', property)"
    >
      <MaskanIcon name="heart" size="20px" />
    </button>
  </article>
</template>

<script setup lang="ts">
import type { Property } from '~/types'
import { defaultPropertyImages, isDemoProperty } from '~/utils/demoProperties'
import { normalizeCityName } from '~~/shared/cities'

const props = defineProps<{
  property: Property
}>()

defineEmits<{
  'toggle-favorite': [property: Property]
}>()

const { t, te } = useI18n()
const localePath = useLocalePath()
const { formatPrice } = useUtils()
const imageFailed = ref(false)

const propertyPath = computed(() => localePath(`/property/${props.property.id}`))
const hasSpecs = computed(() => Boolean(props.property.bedrooms || props.property.area))
const highlightLevel = computed<'basic' | 'pro' | null>(() => {
  if (props.property.boostLevel === 'pro') return 'pro'
  if (props.property.boostLevel === 'basic' || props.property.boosted) return 'basic'
  return null
})
const highlightLabelKey = computed(() => `property.featured_${highlightLevel.value || 'basic'}`)
const isDemo = computed(() => isDemoProperty(props.property))

const configuredImage = computed(() =>
  props.property.images?.[0]
  || defaultPropertyImages[props.property.category]
  || defaultPropertyImages.residential,
)

const fallbackImage = computed(() =>
  defaultPropertyImages[props.property.category] || defaultPropertyImages.residential,
)

const imageSrc = computed(() => imageFailed.value ? fallbackImage.value : configuredImage.value)
const isDefaultImage = computed(() => Object.values(defaultPropertyImages).includes(imageSrc.value))

watch(configuredImage, () => {
  imageFailed.value = false
})

function useFallbackImage() {
  if (imageSrc.value !== fallbackImage.value) imageFailed.value = true
}

const locationParts = computed(() => {
  const location = props.property.location as any
  if (typeof location === 'string') return [location]

  const cityKey = normalizeCityName(location?.city)
  const localizedCity = cityKey && te(`cities.${cityKey}`)
    ? t(`cities.${cityKey}`)
    : location?.city

  return [localizedCity, location?.district]
    .map((part) => String(part || '').trim())
    .filter(Boolean)
})

const priceLabelKey = computed(() => {
  const label = props.property.priceLabel || 'per_month'
  return label.startsWith('property.') ? label : `property.${label}`
})
</script>

<style scoped>
.property-card--photo-first {
  height: 100%;
  border-color: var(--color-border);
  box-shadow: var(--shadow-sm);
}

.property-card--photo-first:hover {
  transform: translateY(-3px);
}

.property-card-link {
  display: flex;
  height: 100%;
  flex-direction: column;
}

.property-card-image-wrapper {
  aspect-ratio: 4 / 3;
  background: var(--color-bg);
}

.property-card-image {
  height: 100%;
  object-fit: cover;
}

.property-card-image-default {
  object-fit: cover;
}

.property-card-labels {
  position: absolute;
  inset-block-start: var(--space-sm);
  inset-inline-start: var(--space-sm);
  display: flex;
  max-width: calc(100% - 4.25rem);
  flex-wrap: wrap;
  gap: 0.35rem;
}

.property-card-badge {
  position: static;
  min-height: 28px;
  padding: 0.25rem 0.6rem;
  border: 1px solid rgba(255, 255, 255, 0.58);
  box-shadow: 0 4px 16px rgba(15, 35, 62, 0.18);
  backdrop-filter: blur(8px);
}

.property-card-badge.is-featured.is-basic {
  border-color: rgba(191, 219, 254, 0.8);
  color: #173f70;
  background: rgba(231, 241, 255, 0.94);
}

.property-card-badge.is-featured.is-pro {
  color: #172033;
  background: rgba(255, 232, 211, 0.94);
}

.property-card-badge.is-demo {
  color: #fff;
  background: rgba(28, 54, 87, 0.88);
}

.image-availability {
  position: absolute;
  inset-inline-end: var(--space-sm);
  inset-block-end: var(--space-sm);
  border: 1px solid rgba(255, 255, 255, 0.55);
  box-shadow: 0 3px 12px rgba(15, 35, 62, 0.16);
  backdrop-filter: blur(8px);
}

.property-card-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.55rem;
  padding: 0.9rem 1rem 1rem;
}

.property-card-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-sm);
}

.property-card-title {
  margin: 0;
  -webkit-line-clamp: 2;
}

.property-card-rating {
  flex: 0 0 auto;
  padding-block-start: 0.08rem;
  color: var(--color-text-primary);
}

.review-count {
  color: var(--color-text-tertiary);
  font-size: 0.7rem;
  font-weight: 500;
}

.property-card-location {
  margin: 0;
}

.location-parts {
  display: flex;
  min-width: 0;
  align-items: center;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.location-parts bdi {
  overflow: hidden;
  text-overflow: ellipsis;
}

.location-parts bdi + bdi::before {
  content: "، ";
}

[dir="ltr"] .location-parts bdi + bdi::before {
  content: ", ";
}

.property-card-footer {
  display: flex;
  min-height: 32px;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-sm);
  margin-top: auto;
  padding-top: 0.35rem;
}

.property-card-specs {
  margin: 0;
}

.property-card-price {
  flex: 0 0 auto;
  margin: 0;
  font-size: var(--fs-base);
  text-align: end;
}

.property-card-fav {
  inset-block-start: var(--space-sm);
  z-index: 2;
  color: #172033;
  box-shadow: 0 3px 14px rgba(15, 35, 62, 0.2);
}

.property-card-fav:focus-visible,
.property-card-link:focus-visible {
  outline: 3px solid var(--color-cta);
  outline-offset: -3px;
}

[data-theme="dark"] .property-card--photo-first {
  border-color: var(--color-border);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
}

[data-theme="dark"] .property-card-badge.is-featured.is-basic {
  border-color: rgba(116, 166, 226, 0.35);
  color: #c3ddff;
  background: rgba(25, 52, 84, 0.9);
}

[data-theme="dark"] .property-card-badge.is-featured.is-pro {
  border-color: rgba(255, 184, 138, 0.35);
  color: #ffd2b5;
  background: rgba(82, 45, 25, 0.9);
}

@media (max-width: 480px) {
  .property-card-image-wrapper {
    aspect-ratio: 16 / 10;
  }
}
</style>
