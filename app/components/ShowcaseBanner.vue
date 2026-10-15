<template>
  <div v-if="user?.showcase" class="showcase-banner" role="status">
    <MaskanIcon name="shield" size="18px" />
    <span
      ><strong>{{ $t('showcase.title') }}</strong> {{ $t('showcase.body') }}</span
    >
  </div>
</template>

<script setup lang="ts">
const { user } = useAuth()
</script>

<style scoped>
.showcase-banner {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  max-width: var(--container-max, 1200px);
  margin: 0 auto var(--space-lg);
  padding: var(--space-sm) var(--space-md);
  border: 1px solid var(--color-cta);
  border-radius: var(--radius-md);
  background: var(--color-cta-light);
  color: var(--color-cta-text);
  font-size: var(--fs-sm);
}
.showcase-banner strong {
  font-weight: 800;
}
</style>
