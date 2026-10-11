<template>
  <section class="detail-gallery" :aria-label="$t('property.gallery')">
    <div class="gallery-stage">
      <button type="button" class="gallery-open" :aria-label="$t('property.open_gallery')" @click="openGallery">
        <img
          :src="selectedImage"
          :alt="name"
          class="detail-image"
          :class="{ 'detail-image-default': isDefaultImage }"
          @error="useFallbackImage"
        />
      </button>

      <span v-if="demo" class="gallery-demo-badge">{{ $t('property.demo_badge') }}</span>
      <span class="gallery-counter" dir="ltr"> {{ selectedIndex + 1 }} / {{ galleryImages.length }} </span>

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
        :class="{ active: selectedIndex === imageIndex }"
        :aria-label="$t('property.show_image', { number: imageIndex + 1 })"
        :aria-current="selectedIndex === imageIndex ? 'true' : undefined"
        @click="selectedIndex = imageIndex"
      >
        <img :src="image" :alt="''" loading="lazy" @error="useFallbackImage" />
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
        <img :src="selectedImage" :alt="name" @error="useFallbackImage" />
        <span class="lightbox-counter" dir="ltr">{{ selectedIndex + 1 }} / {{ galleryImages.length }}</span>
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
  </section>
</template>

<script setup lang="ts">
import type { PropertyCategory } from '~/types'
import { defaultPropertyImages } from '~/utils/demoProperties'

const props = defineProps<{
  images: string[]
  name: string
  category?: PropertyCategory
  demo?: boolean
}>()

const selectedIndex = ref(0)
const galleryOpen = ref(false)
const lightboxDialog = ref<HTMLElement | null>(null)
const lightboxClose = ref<HTMLButtonElement | null>(null)
let previousBodyOverflow = ''
let galleryTrigger: HTMLElement | null = null

const fallbackImage = computed(
  () => (props.category && defaultPropertyImages[props.category]) || defaultPropertyImages.residential,
)
const galleryImages = computed<string[]>(() => {
  const images = props.images.filter(Boolean)
  return images.length ? [...new Set(images)] : [fallbackImage.value]
})
const selectedImage = computed(() => galleryImages.value[selectedIndex.value] || galleryImages.value[0]!)
const isDefaultImage = computed(() => Object.values(defaultPropertyImages).includes(selectedImage.value))

watch(galleryImages, () => {
  selectedIndex.value = 0
})

function previousImage() {
  selectedIndex.value = (selectedIndex.value - 1 + galleryImages.value.length) % galleryImages.value.length
}

function nextImage() {
  selectedIndex.value = (selectedIndex.value + 1) % galleryImages.value.length
}

function useFallbackImage(event: Event) {
  const image = event.currentTarget as HTMLImageElement
  if (image.src.endsWith(fallbackImage.value)) return
  image.src = fallbackImage.value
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

onMounted(() => document.addEventListener('keydown', onGalleryKeydown))
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onGalleryKeydown)
  if (galleryOpen.value) document.body.style.overflow = previousBodyOverflow
})
</script>

<style scoped>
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

@media (max-width: 600px) {
  .detail-gallery {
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
