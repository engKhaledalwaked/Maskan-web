<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div v-if="modelValue" class="boost-overlay" role="dialog" aria-modal="true" @click.self="close">
        <div class="boost-card">
          <button type="button" class="boost-close" :aria-label="$t('common.close')" @click="close">✕</button>

          <header class="boost-head">
            <div class="boost-icon">
              <MaskanIcon name="stats" size="32px" />
            </div>
            <h2>{{ $t('boost.title') }}</h2>
            <p>{{ $t('boost.subtitle', { name: building?.name_ar || '' }) }}</p>
          </header>

          <div v-if="isLoading" class="state-message">{{ $t('common.loading') }}</div>

          <div v-else class="boost-options">
            <button
              v-for="pkg in packages"
              :key="pkg.id"
              type="button"
              class="boost-option"
              :class="{ active: selected?.id === pkg.id }"
              @click="selected = pkg"
            >
              <div class="boost-option-head">
                <strong>{{ locale === 'ar' ? pkg.name_ar : pkg.name_en }}</strong>
                <span>{{ formatPrice(Number(pkg.price_jod)) }}</span>
              </div>
              <small>{{ $t('boost.duration_days', { n: pkg.duration_days }) }}</small>
            </button>
          </div>

          <p class="boost-separate-hint"><MaskanIcon name="shield" size="16px" /> {{ $t('subscription.boost_not_included_desc') }}</p>

          <p v-if="errorMessage" class="status-message error">{{ errorMessage }}</p>

          <button
            class="btn btn-primary btn-block btn-lg"
            :disabled="!selected || busy"
            @click="purchase"
          >
            {{ busy ? $t('common.loading') : $t('boost.purchase') }}
          </button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
interface Building { id: string; name_ar: string }

const props = defineProps<{
  modelValue: boolean
  building: Building | null
}>()

const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

const { locale, t } = useI18n()
const { formatPrice } = useUtils()
const { getAuthHeaders } = useAuth()

const packages = ref<any[]>([])
const selected = ref<any>(null)
const isLoading = ref(false)
const busy = ref(false)
const errorMessage = ref('')

async function load() {
  isLoading.value = true
  try {
    const response = await $fetch<any>('/api/boost-packages')
    if (response.success) {
      packages.value = response.data?.packages || []
      selected.value = packages.value[0] || null
    }
  } finally {
    isLoading.value = false
  }
}

function close() {
  if (busy.value) return
  emit('update:modelValue', false)
}

async function purchase() {
  if (!selected.value || !props.building) return
  busy.value = true
  errorMessage.value = ''
  try {
    const response = await $fetch<any>('/api/payments/initiate', {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: {
        purpose: 'boost',
        buildingId: props.building.id,
        packageId: selected.value.id,
      },
    })
    if (response.success && response.data?.paymentUrl) {
      window.location.href = response.data.paymentUrl
      return
    }
    errorMessage.value = response.error?.message || t('boost.purchase_failed')
  } catch (err: any) {
    errorMessage.value = err?.data?.error?.message || t('boost.purchase_failed')
  } finally {
    busy.value = false
  }
}

watch(
  () => props.modelValue,
  (open) => {
    if (open && !packages.value.length) load()
    if (!open) {
      errorMessage.value = ''
    }
  },
)
</script>

<style scoped>
.boost-overlay {
  position: fixed; inset: 0;
  background: rgba(11, 43, 86, 0.55);
  backdrop-filter: blur(4px);
  display: flex; align-items: center; justify-content: center;
  z-index: 1000;
  padding: var(--space-md);
}

.boost-card {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: var(--space-xl);
  width: 100%;
  max-width: 480px;
  box-shadow: var(--shadow-xl);
  position: relative;
}

.boost-close {
  position: absolute;
  top: var(--space-md);
  inset-inline-end: var(--space-md);
  background: transparent; border: none;
  cursor: pointer; font-size: 1.25rem;
  color: var(--color-text-tertiary);
}

.boost-head { text-align: center; margin-bottom: var(--space-lg); }
.boost-icon {
  width: 64px; height: 64px; border-radius: 50%;
  background: rgba(255,107,53,0.12);
  color: var(--color-cta);
  display: flex; align-items: center; justify-content: center;
  margin: 0 auto var(--space-sm);
}
.boost-head h2 { color: var(--color-text-primary); margin: 0 0 var(--space-xs); font-size: var(--fs-xl); }
.boost-head p { color: var(--color-text-secondary); margin: 0; font-size: var(--fs-sm); }

.boost-options {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  margin-bottom: var(--space-md);
}

.boost-option {
  background: var(--color-bg);
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--space-md);
  text-align: start;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}
.boost-option.active { border-color: var(--color-cta); background: var(--color-cta-light); color: var(--color-cta); }
.boost-option-head {
  display: flex; justify-content: space-between; gap: var(--space-sm);
  font-weight: 700; color: inherit;
}
.boost-option small { color: var(--color-text-tertiary); font-size: var(--fs-xs); }
.boost-option.active small { color: var(--color-cta); }
.boost-separate-hint { display: flex; align-items: flex-start; gap: var(--space-xs); margin: 0 0 var(--space-md); padding: var(--space-sm); border-radius: var(--radius-sm); color: var(--color-text-secondary); background: var(--color-bg); font-size: var(--fs-xs); }

.status-message {
  margin: var(--space-sm) 0;
  padding: var(--space-sm);
  border-radius: var(--radius-sm);
  font-size: var(--fs-sm);
}
.status-message.error { background: rgba(239,68,68,0.12); color: var(--color-error); }

.modal-fade-enter-active, .modal-fade-leave-active { transition: opacity 0.2s ease; }
.modal-fade-enter-from, .modal-fade-leave-to { opacity: 0; }
</style>
