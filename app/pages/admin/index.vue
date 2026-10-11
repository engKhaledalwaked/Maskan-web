<template>
  <div class="admin-page">
    <div class="container-md">
      <h1>{{ $t('admin.overview') }}</h1>

      <div class="cards">
        <NuxtLink :to="localePath('/admin/host-requests')" class="card">
          <MaskanIcon name="account" size="32px" />
          <h2>{{ $t('admin.host_requests') }}</h2>
          <p>{{ $t('admin.host_requests_desc') }}</p>
        </NuxtLink>
        <NuxtLink :to="localePath('/admin/users')" class="card">
          <MaskanIcon name="account" size="32px" />
          <h2>{{ $t('admin.users') }}</h2>
          <p>{{ $t('admin.users_desc') }}</p>
        </NuxtLink>
        <NuxtLink :to="localePath('/admin/properties')" class="card">
          <MaskanIcon name="building" size="32px" />
          <h2>{{ $t('admin.properties') }}</h2>
          <p>{{ $t('admin.properties_desc') }}</p>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })

const localePath = useLocalePath()
const { t } = useI18n()
useHead({ title: () => `${t('admin.overview')} — ${t('app.name')}` })
</script>

<style scoped>
.admin-page {
  min-height: 100vh;
  padding: var(--space-xl) 0;
}
h1 {
  font-size: var(--fs-2xl);
  margin-bottom: var(--space-lg);
  color: var(--color-text-primary);
}
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: var(--space-md);
}
.card {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  padding: var(--space-lg);
  color: var(--color-text-primary);
  transition: box-shadow var(--transition-base);
}
.card:hover {
  box-shadow: var(--shadow-card-hover);
}
.card h2 {
  margin: var(--space-xs) 0;
  font-size: var(--fs-lg);
}
.card p {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  margin: 0;
}
</style>
