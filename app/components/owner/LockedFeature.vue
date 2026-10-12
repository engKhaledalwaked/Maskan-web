<template>
  <div class="locked-feature" :class="{ 'is-compact': compact }">
    <!-- Blurred placeholder content (an element with class "blurred-preview"). -->
    <slot />
    <div class="lock-message">
      <MaskanIcon name="shield" size="24px" />
      <span>{{ message }}</span>
      <NuxtLink :to="localePath('/owner/subscription')">{{ linkLabel }}</NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  message: string
  linkLabel: string
  compact?: boolean
}>()

const localePath = useLocalePath()
</script>

<style scoped>
.locked-feature {
  position: relative;
  overflow: hidden;
  min-height: 118px;
  margin-top: var(--space-md);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg);
}
.locked-feature.is-compact {
  margin-top: 0;
}
:slotted(.blurred-preview) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 116px;
  padding: var(--space-lg);
  color: var(--color-text-primary);
  font-size: var(--fs-xl);
  font-weight: 800;
  filter: blur(7px);
  user-select: none;
  opacity: 0.55;
}
.lock-message {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 3px;
  padding: var(--space-sm);
  color: var(--color-text-secondary);
  text-align: center;
  font-size: var(--fs-xs);
  font-weight: 700;
  background: color-mix(in srgb, var(--color-surface) 58%, transparent);
  backdrop-filter: blur(2px);
}
.lock-message a {
  color: var(--color-cta);
  font-weight: 800;
}
</style>
