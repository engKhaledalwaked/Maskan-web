<template>
  <section v-if="quota" class="quota-card" :class="{ 'is-exhausted': quota.remaining === 0 }">
    <div class="quota-icon"><MaskanIcon name="calendar" size="24px" /></div>
    <div class="quota-copy">
      <strong v-if="quota.limit === -1">{{ $t('owner.listings.quota_unlimited', { used: quota.used }) }}</strong>
      <strong v-else>{{ $t('owner.listings.quota_usage', { used: quota.used, limit: quota.limit }) }}</strong>
      <p>
        {{ $t('owner.listings.quota_rules') }}
        <template v-if="quota.resetsAt">
          {{ $t('owner.listings.quota_resets', { date: formatDate(quota.resetsAt) }) }}
        </template>
      </p>
      <div v-if="quota.limit !== -1" class="quota-bar" role="presentation">
        <span :style="{ width: `${Math.min(100, (quota.used / quota.limit) * 100)}%` }"></span>
      </div>
      <p v-if="quota.remaining === 0" class="quota-warning">{{ $t('owner.listings.quota_exhausted') }}</p>
    </div>
    <NuxtLink v-if="quota.remaining === 0" :to="localePath('/owner/subscription')" class="btn btn-secondary btn-sm">
      {{ $t('owner.listings.upgrade_plan') }}
    </NuxtLink>
  </section>
</template>

<script setup lang="ts">
import type { ListingQuota } from '~/composables/useListingQuota'

defineProps<{ quota: ListingQuota | null }>()

const localePath = useLocalePath()
const { formatDate } = useUtils()
</script>

<style scoped>
.quota-card {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: var(--space-md);
  margin-bottom: var(--space-xl);
  padding: var(--space-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}
.quota-card.is-exhausted {
  border-color: rgba(239, 68, 68, 0.35);
  background: rgba(239, 68, 68, 0.05);
}
.quota-icon {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  border-radius: var(--radius-md);
  background: var(--color-bg);
}
.quota-copy {
  display: grid;
  gap: 4px;
  min-width: 0;
}
.quota-copy strong {
  color: var(--color-text-primary);
}
.quota-copy p {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}
.quota-bar {
  height: 6px;
  overflow: hidden;
  border-radius: var(--radius-full);
  background: var(--color-bg);
}
.quota-bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--color-cta);
}
.quota-warning {
  color: var(--color-error) !important;
  font-weight: 700;
}
.btn-sm {
  padding: 0.4rem 0.8rem;
  font-size: var(--fs-xs);
}
@media (max-width: 720px) {
  .quota-card {
    grid-template-columns: auto 1fr;
  }
  .quota-card .btn {
    grid-column: 1 / -1;
  }
}
</style>
