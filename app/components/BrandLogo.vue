<template>
  <img
    :src="src"
    :alt="alt"
    :width="numericSize"
    :height="numericSize"
    class="brand-logo"
    :style="{ width: cssSize, height: cssSize }"
    decoding="async"
    loading="eager"
  />
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    size?: string | number
    alt?: string
    src?: string
  }>(),
  {
    size: '34px',
    alt: 'Maskan',
    src: '/maskan-logo.png',
  },
)

const cssSize = computed(() =>
  typeof props.size === 'number' ? `${props.size}px` : props.size,
)

const numericSize = computed(() => {
  const value = typeof props.size === 'number' ? props.size : parseInt(props.size, 10)
  return Number.isFinite(value) ? value : 34
})
</script>

<style scoped>
.brand-logo {
  display: inline-block;
  object-fit: contain;
}
</style>
