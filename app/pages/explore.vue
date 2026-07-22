<template>
  <main class="explore-page">
    <div class="container">
      <PropertyExplorer />
    </div>
  </main>
</template>

<script setup lang="ts">
definePageMeta({
  layout: 'default',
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
