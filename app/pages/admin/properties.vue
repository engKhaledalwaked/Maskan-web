<template>
  <div class="admin-page">
    <div class="container-md">
      <header class="page-head">
        <h1>{{ $t('admin.properties') }}</h1>
      </header>

      <div v-if="isLoading" class="empty-state">
        <p>{{ $t('common.loading') }}</p>
      </div>

      <table v-else-if="properties.length" class="admin-table">
        <thead>
          <tr>
            <th>{{ $t('admin.name') }}</th>
            <th>{{ $t('admin.host') }}</th>
            <th>{{ $t('admin.category') }}</th>
            <th>{{ $t('owner.property_form.city') }}</th>
            <th>{{ $t('property.rating') || 'Rating' }}</th>
            <th>{{ $t('admin.status') }}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in properties" :key="p.id" :class="{ inactive: !p.is_active }">
            <td>
              <strong>{{ p.name_ar }}</strong>
            </td>
            <td>{{ p.host?.first_name }} {{ p.host?.last_name }}</td>
            <td>{{ $t(`categories.${p.category}`) }}</td>
            <td>{{ p.city }}</td>
            <td>★ {{ Number(p.avg_rating || 0).toFixed(1) }} ({{ p.review_count || 0 }})</td>
            <td>
              <span class="status-pill" :class="p.is_active ? 'is-active' : 'is-inactive'">
                {{ p.is_active ? $t('admin.published') : $t('admin.hidden') }}
              </span>
              <span v-if="p.is_featured" class="status-pill is-boosted">{{ $t('owner.manage.boosted') }}</span>
            </td>
            <td>
              <button class="btn btn-ghost btn-sm" :disabled="busy === p.id" @click="toggleActive(p)">
                {{ p.is_active ? $t('admin.hide') : $t('admin.publish') }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>

      <div v-else class="empty-state">
        <p>{{ $t('admin.no_properties') }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })

const { t } = useI18n()
const { getAuthHeaders } = useAuth()

useHead({ title: () => `${t('admin.properties')} — ${t('app.name')}` })

const properties = ref<any[]>([])
const isLoading = ref(false)
const busy = ref('')

async function load() {
  isLoading.value = true
  try {
    const response = await $fetch<any>('/api/admin/properties', {
      headers: await getAuthHeaders(),
    })
    if (response.success) properties.value = response.data?.properties || []
  } finally {
    isLoading.value = false
  }
}

async function toggleActive(p: any) {
  busy.value = p.id
  try {
    await $fetch(`/api/admin/properties/${p.id}/toggle-active`, {
      method: 'POST',
      headers: await getAuthHeaders(),
    })
    await load()
  } finally {
    busy.value = ''
  }
}

onMounted(load)
</script>

<style scoped>
.admin-page {
  min-height: 100vh;
  padding: var(--space-xl) 0;
}
.page-head {
  margin-bottom: var(--space-lg);
}
.page-head h1 {
  font-size: var(--fs-2xl);
  color: var(--color-text-primary);
}
.empty-state {
  text-align: center;
  padding: var(--space-2xl) 0;
  color: var(--color-text-secondary);
}

.admin-table {
  width: 100%;
  border-collapse: collapse;
  background: var(--color-surface);
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--color-border-light);
}
.admin-table th,
.admin-table td {
  padding: var(--space-sm) var(--space-md);
  font-size: var(--fs-sm);
  text-align: start;
}
.admin-table th {
  background: var(--color-bg);
  color: var(--color-text-secondary);
  font-weight: 700;
}
.admin-table tr {
  border-bottom: 1px solid var(--color-border-light);
}
.admin-table tr.inactive {
  opacity: 0.5;
}

.status-pill {
  display: inline-flex;
  padding: 0.2rem 0.6rem;
  border-radius: var(--radius-full);
  font-weight: 700;
  font-size: var(--fs-xs);
  margin-inline-end: var(--space-xs);
}
.status-pill.is-active {
  background: rgba(16, 185, 129, 0.12);
  color: var(--color-success);
}
.status-pill.is-inactive {
  background: rgba(239, 68, 68, 0.12);
  color: var(--color-error);
}
.status-pill.is-boosted {
  background: var(--color-cta-light);
  color: var(--color-cta);
}

.btn-sm {
  padding: 0.35rem 0.75rem;
  font-size: var(--fs-xs);
}
</style>
