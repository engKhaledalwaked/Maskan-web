<template>
  <article class="property-card">
    <NuxtLink :to="propertyPath" class="property-card-link" :aria-label="property.name">
      <div class="property-card-image-wrapper">
        <img
          :src="imageSrc"
          :alt="property.name"
          class="property-card-image"
          :class="{ 'property-card-image-default': isDefaultImage }"
          loading="lazy"
        >
        <span v-if="property.boosted" class="property-card-badge">
          <MaskanIcon name="review" mode="dark" size="16px" />
          {{ $t('property.featured') }}
        </span>
      </div>

      <div class="property-card-body">
        <h3 class="property-card-title">{{ property.name }}</h3>
        <p class="property-card-location">
          <MaskanIcon name="location" size="18px" />
          {{ locationText }}
        </p>
        <div v-if="hasSpecs" class="property-card-specs">
          <span v-if="property.bedrooms"><MaskanIcon name="bed" size="16px" /> {{ property.bedrooms }} {{ $t('property.bedrooms_short') }}</span>
          <span v-if="property.bathrooms">{{ property.bathrooms }} {{ $t('property.bathrooms_short') }}</span>
          <span v-if="property.area"><MaskanIcon name="stats" size="16px" /> {{ property.area }} {{ $t('property.area_unit') }}</span>
        </div>
        <div class="property-card-meta">
          <span class="property-card-rating" :class="{ 'is-empty': !property.rating }">
            <MaskanIcon name="review" size="16px" />
            <template v-if="property.rating">{{ property.rating.toFixed(1) }}</template>
            <template v-else>{{ $t('reviews.no_ratings') }}</template>
          </span>
          <span class="property-card-availability" :class="`is-${property.availability || 'unknown'}`">
            {{ $t(`property.${property.availability || 'unknown'}`) }}
          </span>
        </div>
        <p class="property-card-price">
          {{ formatPrice(property.price) }}
          <span>{{ $t(priceLabelKey) }}</span>
        </p>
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
import { defaultPropertyImages } from '~/utils/demoProperties'

const props = defineProps<{
  property: Property
}>()

defineEmits<{
  'toggle-favorite': [property: Property]
}>()

const { locale } = useI18n()
const localePath = useLocalePath()
const { formatPrice } = useUtils()
const propertyPath = computed(() => localePath(`/property/${props.property.id}`))
const hasSpecs = computed(() => Boolean(props.property.bedrooms || props.property.bathrooms || props.property.area))

const imageSrc = computed(() =>
  props.property.images?.[0] ||
  defaultPropertyImages[props.property.category] ||
  defaultPropertyImages.residential
)

const isDefaultImage = computed(() => Object.values(defaultPropertyImages).includes(imageSrc.value))

const locationText = computed(() => {
  const location = props.property.location as any
  if (typeof location === 'string') return location
  return [location.city, location.district, location.address].filter(Boolean).join(locale.value === 'ar' ? '، ' : ', ')
})

const priceLabelKey = computed(() => {
  const label = props.property.priceLabel
  return label.startsWith('property.') ? label : `property.${label}`
})

</script>
