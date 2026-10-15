<template>
  <article class="manage-item">
    <img class="manage-image" :src="image" :alt="title" loading="lazy" />
    <div class="manage-content">
      <div class="manage-title-row">
        <div class="manage-title-copy">
          <h2>{{ title }}</h2>
          <p>{{ subtitle }}</p>
        </div>
        <div class="manage-pills"><slot name="pills" /></div>
      </div>
      <div v-if="metrics.length" class="manage-metrics" :style="{ '--metric-count': metrics.length }">
        <span v-for="metric in metrics" :key="metric.label" class="manage-metric">
          <strong>{{ metric.value }}</strong>
          <small>{{ metric.label }}</small>
        </span>
      </div>
      <slot />
      <div class="manage-actions"><slot name="actions" /></div>
    </div>
  </article>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    image: string
    title: string
    subtitle: string
    metrics?: Array<{ label: string; value: string | number }>
  }>(),
  { metrics: () => [] },
)
</script>

<style scoped>
.manage-item {
  display: grid;
  grid-template-columns: clamp(180px, 22vw, 240px) minmax(0, 1fr);
  overflow: hidden;
  color: var(--color-text-primary);
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-card);
  transition:
    box-shadow var(--transition-base),
    transform var(--transition-base);
}
.manage-item:hover {
  box-shadow: var(--shadow-card-hover);
  transform: translateY(-3px);
}
.manage-image {
  width: 100%;
  height: 100%;
  min-height: 172px;
  object-fit: cover;
  background: #eaf1fb;
}
.manage-content {
  padding: var(--space-lg);
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}
.manage-title-row {
  display: flex;
  justify-content: space-between;
  gap: var(--space-md);
}
.manage-title-copy {
  min-width: 0;
}
.manage-title-row h2 {
  font-size: var(--fs-lg);
  line-height: 1.35;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
}
.manage-title-row p {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
}
.manage-pills {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-content: flex-start;
  gap: var(--space-xs);
}
.manage-metrics {
  display: grid;
  grid-template-columns: repeat(var(--metric-count, 4), minmax(0, 1fr));
  gap: var(--space-sm);
}
.manage-metric {
  min-width: 0;
  display: grid;
  gap: 2px;
  padding: var(--space-sm) var(--space-xs);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  color: var(--color-text-secondary);
  text-align: center;
}
.manage-metric strong {
  color: var(--color-text-primary);
  font-size: var(--fs-md);
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}
.manage-metric small {
  overflow: hidden;
  font-size: var(--fs-xs);
  font-weight: 800;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.manage-actions {
  margin-top: auto;
  padding-top: var(--space-xs);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-sm);
}
.manage-actions:empty {
  display: none;
}

@media (max-width: 720px) {
  .manage-title-row {
    align-items: flex-start;
    flex-direction: column;
  }
  .manage-pills {
    justify-content: flex-start;
  }
  .manage-item {
    grid-template-columns: 1fr;
  }
  .manage-image {
    height: 180px;
    min-height: 0;
  }
  .manage-metrics {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
