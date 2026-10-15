<template>
  <span class="status-pill" :class="`is-${tone}`"><slot /></span>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'boost' | 'boost-pro'
  }>(),
  { tone: 'neutral' },
)
</script>

<style scoped>
.status-pill {
  height: fit-content;
  border-radius: var(--radius-full);
  background: var(--color-bg);
  color: var(--color-text-secondary);
  padding: 0.25rem 0.75rem;
  font-size: var(--fs-xs);
  font-weight: 800;
  white-space: nowrap;
}
.status-pill.is-success {
  color: var(--color-success);
  background: rgba(16, 185, 129, 0.12);
}
.status-pill.is-warning {
  color: var(--color-warning);
  background: rgba(245, 158, 11, 0.12);
}
.status-pill.is-danger {
  color: var(--color-error);
  background: rgba(239, 68, 68, 0.12);
}
.status-pill.is-info {
  color: var(--color-primary);
  background: rgba(31, 76, 130, 0.1);
}
.status-pill.is-boost {
  background: var(--color-cta-light);
  color: var(--color-cta);
}
.status-pill.is-boost-pro {
  border: 1px solid rgba(245, 158, 11, 0.35);
  color: #92400e;
  background: linear-gradient(135deg, rgba(252, 211, 77, 0.34), rgba(245, 158, 11, 0.18));
}
[data-theme='dark'] .status-pill.is-boost {
  color: #ff8a5c;
  background: rgba(255, 107, 53, 0.16);
}
[data-theme='dark'] .status-pill.is-boost-pro {
  border-color: rgba(251, 191, 36, 0.36);
  color: #fcd34d;
  background: rgba(245, 158, 11, 0.14);
}
</style>
