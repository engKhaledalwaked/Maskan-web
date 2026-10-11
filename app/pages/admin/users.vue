<template>
  <div class="admin-page">
    <div class="container-md">
      <header class="page-head">
        <h1>{{ $t('admin.users') }}</h1>
        <div class="filters">
          <button
            v-for="filter in roleFilters"
            :key="filter"
            class="filter-btn"
            :class="{ active: role === filter }"
            type="button"
            @click="setRole(filter)"
          >
            {{ $t(`admin.role_${filter}`) }}
          </button>
        </div>
      </header>

      <div v-if="isLoading" class="empty-state">
        <p>{{ $t('common.loading') }}</p>
      </div>

      <table v-else-if="users.length" class="admin-table">
        <thead>
          <tr>
            <th>{{ $t('admin.name') }}</th>
            <th>{{ $t('admin.role') }}</th>
            <th>{{ $t('auth.phone') }}</th>
            <th>{{ $t('auth.email') }}</th>
            <th>{{ $t('admin.created_at') }}</th>
            <th>{{ $t('admin.status') }}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="u in users" :key="u.id" :class="{ inactive: !u.is_active }">
            <td>{{ u.first_name }} {{ u.last_name }}</td>
            <td>{{ $t(`admin.role_${u.role}`) }}</td>
            <td dir="ltr">{{ u.phone }}</td>
            <td dir="ltr">{{ u.email || '—' }}</td>
            <td>{{ formatDate(u.created_at) }}</td>
            <td>
              <span class="status-pill" :class="u.is_active ? 'is-active' : 'is-inactive'">
                {{ u.is_active ? $t('admin.active') : $t('admin.inactive') }}
              </span>
            </td>
            <td>
              <button class="btn btn-ghost btn-sm" :disabled="busy === u.id" @click="toggleActive(u)">
                {{ u.is_active ? $t('admin.deactivate') : $t('admin.activate') }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>

      <div v-else class="empty-state">
        <p>{{ $t('admin.no_users') }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })

const { t } = useI18n()
const { formatDate } = useUtils()
const { getAuthHeaders } = useAuth()

useHead({ title: () => `${t('admin.users')} — ${t('app.name')}` })

const roleFilters = ['all', 'tenant', 'host', 'admin'] as const
const role = ref<(typeof roleFilters)[number]>('all')
const users = ref<any[]>([])
const isLoading = ref(false)
const busy = ref('')

async function load() {
  isLoading.value = true
  try {
    const response = await $fetch<any>(`/api/admin/users?role=${role.value}`, {
      headers: await getAuthHeaders(),
    })
    if (response.success) users.value = response.data?.users || []
  } finally {
    isLoading.value = false
  }
}

function setRole(next: (typeof roleFilters)[number]) {
  role.value = next
  load()
}

async function toggleActive(u: any) {
  busy.value = u.id
  try {
    await $fetch(`/api/admin/users/${u.id}/toggle-active`, {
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
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-md);
  margin-bottom: var(--space-lg);
}
.page-head h1 {
  font-size: var(--fs-2xl);
  margin: 0;
  color: var(--color-text-primary);
}
.filters {
  display: flex;
  gap: var(--space-xs);
}
.filter-btn {
  background: var(--color-surface);
  border: 1.5px solid var(--color-border);
  padding: 0.4rem 0.85rem;
  border-radius: var(--radius-full);
  font-size: var(--fs-sm);
  font-weight: 700;
  cursor: pointer;
  color: var(--color-text-secondary);
}
.filter-btn.active {
  border-color: var(--color-cta);
  background: var(--color-cta-light);
  color: var(--color-cta);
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
}
.status-pill.is-active {
  background: rgba(16, 185, 129, 0.12);
  color: var(--color-success);
}
.status-pill.is-inactive {
  background: rgba(239, 68, 68, 0.12);
  color: var(--color-error);
}

.btn-sm {
  padding: 0.35rem 0.75rem;
  font-size: var(--fs-xs);
}
</style>
