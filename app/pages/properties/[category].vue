<template>
  <main class="explore-page">
    <div class="container">
      <PropertyExplorer :initial-category="category" />
    </div>
  </main>
</template>

<script setup lang="ts">
import type { PropertyCategory } from '~/types'

definePageMeta({
  layout: 'default',
})

const route = useRoute()
const category = computed<PropertyCategory>(() => {
  const requested = String(route.params.category || '')
  if (requested === 'tourist' || requested === 'student' || requested === 'residential') return requested
  return 'residential'
})
</script>

<style scoped>
.explore-page {
  min-height: 100vh;
  padding-block: var(--space-lg) var(--space-3xl);
  background: var(--color-bg);
}

@media (max-width: 600px) {
  .explore-page {
    padding-top: 0;
  }
}
</style>
