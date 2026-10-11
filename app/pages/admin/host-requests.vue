<template>
  <div class="admin-page">
    <div class="container-md">
      <header class="page-head">
        <h1>{{ $t('admin.host_requests') }}</h1>
        <div class="filters">
          <button
            v-for="filter in filters"
            :key="filter"
            type="button"
            class="filter-btn"
            :class="{ active: status === filter }"
            @click="setStatus(filter)"
          >
            {{ $t(`admin.filter_${filter}`) }}
          </button>
        </div>
      </header>

      <div v-if="isLoading" class="empty-state">
        <p>{{ $t('common.loading') }}</p>
      </div>

      <div v-else-if="!requests.length" class="empty-state">
        <p>{{ $t('admin.no_requests') }}</p>
      </div>

      <ul v-else class="request-list">
        <li v-for="r in requests" :key="r.id" class="request-card">
          <div class="request-info">
            <div class="row">
              <strong>{{ r.first_name }} {{ r.last_name }}</strong>
              <span class="status-pill" :class="`is-${r.status}`">{{ $t(`admin.status_${r.status}`) }}</span>
            </div>
            <p class="meta">
              📞 <span dir="ltr">{{ r.phone }}</span>
            </p>
            <p v-if="r.email" class="meta">
              ✉️ <span dir="ltr">{{ r.email }}</span>
            </p>
            <p class="meta">{{ formatDateTime(r.created_at) }}</p>
            <p v-if="r.rejection_reason" class="reason">{{ r.rejection_reason }}</p>
          </div>

          <div class="request-docs">
            <a
              v-if="r.id_front_signed_url"
              :href="r.id_front_signed_url"
              target="_blank"
              rel="noopener"
              class="doc-thumb"
            >
              <img :src="r.id_front_signed_url" alt="ID front" />
              <span>{{ $t('admin.id_front') }}</span>
            </a>
            <a
              v-if="r.id_back_signed_url"
              :href="r.id_back_signed_url"
              target="_blank"
              rel="noopener"
              class="doc-thumb"
            >
              <img :src="r.id_back_signed_url" alt="ID back" />
              <span>{{ $t('admin.id_back') }}</span>
            </a>
          </div>

          <div v-if="r.status === 'pending'" class="request-actions">
            <button class="btn btn-primary" :disabled="busy === r.id" @click="approve(r.id)">
              {{ busy === r.id ? $t('common.loading') : $t('admin.approve') }}
            </button>
            <button class="btn btn-ghost" :disabled="busy === r.id" @click="reject(r)">
              {{ $t('admin.reject') }}
            </button>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })

const { t } = useI18n()
const { formatDateTime } = useUtils()
const { getAuthHeaders } = useAuth()

useHead({ title: () => `${t('admin.host_requests')} — ${t('app.name')}` })

const filters = ['pending', 'approved', 'rejected'] as const
const status = ref<(typeof filters)[number]>('pending')
const requests = ref<any[]>([])
const isLoading = ref(false)
const busy = ref('')

async function load() {
  isLoading.value = true
  try {
    const response = await $fetch<any>(`/api/admin/host-requests?status=${status.value}`, {
      headers: await getAuthHeaders(),
    })
    if (response.success) requests.value = response.data?.requests || []
  } finally {
    isLoading.value = false
  }
}

function setStatus(next: (typeof filters)[number]) {
  status.value = next
  load()
}

async function approve(id: string) {
  if (!confirm(t('admin.approve_confirm'))) return
  busy.value = id
  try {
    await $fetch(`/api/admin/host-requests/${id}/approve`, {
      method: 'POST',
      headers: await getAuthHeaders(),
    })
    await load()
  } finally {
    busy.value = ''
  }
}

async function reject(request: any) {
  const reason = prompt(t('admin.reject_reason_prompt'))
  if (reason === null) return
  busy.value = request.id
  try {
    await $fetch(`/api/admin/host-requests/${request.id}/reject`, {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: { reason },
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

.request-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}
.request-card {
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  padding: var(--space-md);
  display: grid;
  grid-template-columns: minmax(200px, 1fr) auto auto;
  gap: var(--space-md);
  align-items: center;
}

.request-info .row {
  display: flex;
  gap: var(--space-sm);
  align-items: center;
  margin-bottom: var(--space-xs);
}
.request-info .meta {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  margin: 0;
}
.request-info .reason {
  color: var(--color-error);
  font-size: var(--fs-xs);
  margin-top: var(--space-xs);
}

.status-pill {
  font-size: var(--fs-xs);
  font-weight: 700;
  padding: 0.2rem 0.6rem;
  border-radius: var(--radius-full);
}
.status-pill.is-pending {
  background: rgba(245, 158, 11, 0.12);
  color: var(--color-warning);
}
.status-pill.is-approved {
  background: rgba(16, 185, 129, 0.12);
  color: var(--color-success);
}
.status-pill.is-rejected {
  background: rgba(239, 68, 68, 0.12);
  color: var(--color-error);
}

.request-docs {
  display: flex;
  gap: var(--space-sm);
}
.doc-thumb {
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 80px;
}
.doc-thumb img {
  width: 80px;
  height: 60px;
  object-fit: cover;
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border);
}
.doc-thumb span {
  font-size: 10px;
  color: var(--color-text-tertiary);
  text-align: center;
}

.request-actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  min-width: 110px;
}

@media (max-width: 800px) {
  .request-card {
    grid-template-columns: 1fr;
  }
  .request-actions {
    flex-direction: row;
  }
}
</style>
