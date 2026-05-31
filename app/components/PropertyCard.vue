<template>
  <article
    class="property-card property-card-link"
    role="link"
    tabindex="0"
    @click="openProperty"
    @keydown.enter.prevent="openProperty"
    @keydown.space.prevent="openProperty"
  >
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
      <button
        class="property-card-fav"
        :class="{ saved: property.saved }"
        type="button"
        :aria-pressed="property.saved"
        :aria-label="property.saved ? $t('property.save') : $t('property.save')"
        @click.prevent.stop="$emit('toggle-favorite', property)"
      >
        <MaskanIcon name="heart" size="20px" />
      </button>
    </div>

    <div class="property-card-body">
      <h3 class="property-card-title">{{ property.name }}</h3>
      <p class="property-card-location">
        <MaskanIcon name="location" size="18px" />
        {{ locationText }}
      </p>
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
const router = useRouter()
const { formatPrice } = useUtils()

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

function openProperty() {
  router.push(localePath(`/property/${props.property.id}`))
}
</script>
