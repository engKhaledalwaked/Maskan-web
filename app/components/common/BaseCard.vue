<template>
  <div :class="['base-card', { 'base-card--clickable': clickable }]">
    <div v-if="$slots.header" class="base-card__header">
      <slot name="header" />
    </div>
    <div class="base-card__body">
      <slot />
    </div>
    <div v-if="$slots.footer" class="base-card__footer">
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup lang="ts">
interface Props {
  clickable?: boolean
}

withDefaults(defineProps<Props>(), {
  clickable: false,
})
</script>

<style scoped>
.base-card {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  border: 1px solid var(--color-border-light);
  overflow: hidden;
  transition: all var(--transition-base);
}

.base-card--clickable {
  cursor: pointer;
}

.base-card--clickable:hover {
  box-shadow: var(--shadow-card-hover);
  transform: translateY(-4px);
}

.base-card__header {
  padding: var(--space-md);
  border-bottom: 1px solid var(--color-border-light);
}

.base-card__body {
  padding: var(--space-md);
}

.base-card__footer {
  padding: var(--space-md);
  border-top: 1px solid var(--color-border-light);
}
</style>