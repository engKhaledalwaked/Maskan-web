<template>
  <Teleport to="body">
    <div v-if="request" class="modal-overlay" @click.self="close" @keydown.esc="close">
      <section class="modal-content cliq-dialog" role="dialog" aria-modal="true" aria-labelledby="cliq-dialog-title">
        <button type="button" autofocus class="modal-close" :aria-label="$t('common.close')" @click="close">✕</button>
        <h2 id="cliq-dialog-title" class="cliq-title">{{ $t('cliq.title') }}</h2>

        <div class="cliq-amount">
          <span>{{ $t('cliq.amount_label') }}</span>
          <strong>{{ formatPrice(request.amount) }}</strong>
        </div>

        <ol class="cliq-steps">
          <li>{{ $t('cliq.step_open_bank') }}</li>
          <li>
            {{ $t('cliq.step_transfer') }}
            <span class="cliq-copy-row">
              <bdi dir="ltr" class="cliq-value">{{ request.alias }}</bdi>
              <button type="button" class="cliq-copy" @click="copy('alias', request.alias)">
                {{ copiedField === 'alias' ? $t('cliq.copied') : $t('cliq.copy') }}
              </button>
            </span>
            <small v-if="request.accountName">{{ $t('cliq.beneficiary', { name: request.accountName }) }}</small>
          </li>
          <li>
            {{ $t('cliq.step_reference') }}
            <span class="cliq-copy-row">
              <bdi dir="ltr" class="cliq-value">{{ request.reference }}</bdi>
              <button type="button" class="cliq-copy" @click="copy('reference', request.reference)">
                {{ copiedField === 'reference' ? $t('cliq.copied') : $t('cliq.copy') }}
              </button>
            </span>
          </li>
        </ol>

        <div class="cliq-notice cliq-notice--warning" role="note">
          <MaskanIcon name="shield" size="20px" />
          <div>
            <strong>{{ $t('cliq.name_match_title') }}</strong>
            <p>{{ $t('cliq.name_match_desc', { name: request.payerName }) }}</p>
          </div>
        </div>

        <div class="cliq-notice" role="note">
          <MaskanIcon name="calendar" size="20px" />
          <p>{{ $t('cliq.activation_notice') }}</p>
        </div>

        <div class="cliq-actions">
          <button type="button" class="btn btn-ghost" @click="close">{{ $t('cliq.later') }}</button>
          <NuxtLink :to="localePath({ path: '/owner/billing', query: { status: 'cliq' } })" class="btn btn-primary">
            {{ $t('cliq.done') }}
          </NuxtLink>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
export interface CliqPaymentRequest {
  method: 'cliq'
  paymentId: string
  reference: string
  amount: number
  currency: string
  alias: string
  accountName: string
  /** Registered account name the CliQ sender name must match. */
  payerName: string
}

defineProps<{ request: CliqPaymentRequest | null }>()
const emit = defineEmits<{ close: [] }>()

const localePath = useLocalePath()
const { formatPrice } = useUtils()
const copiedField = ref<'alias' | 'reference' | ''>('')

async function copy(field: 'alias' | 'reference', value: string) {
  try {
    await navigator.clipboard.writeText(value)
    copiedField.value = field
    setTimeout(() => {
      if (copiedField.value === field) copiedField.value = ''
    }, 2000)
  } catch {
    // Clipboard can be blocked; the value stays visible for manual copying.
  }
}

function close() {
  emit('close')
}
</script>

<style scoped>
.cliq-dialog {
  max-width: 500px;
  max-height: calc(100vh - 2 * var(--space-lg));
  overflow-y: auto;
}
.cliq-title {
  margin-bottom: var(--space-lg);
  color: var(--color-text-primary);
  font-size: var(--fs-xl);
  text-align: center;
}
.cliq-amount {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  margin-bottom: var(--space-lg);
  padding: var(--space-md);
  border-radius: var(--radius-md);
  background: var(--color-bg);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}
.cliq-amount strong {
  color: var(--color-cta);
  font-size: var(--fs-xl);
}
.cliq-steps {
  display: grid;
  gap: var(--space-md);
  margin: 0 0 var(--space-lg);
  padding-inline-start: 1.25rem;
  color: var(--color-text-primary);
  font-size: var(--fs-sm);
  line-height: 1.7;
}
.cliq-steps small {
  display: block;
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}
.cliq-copy-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  margin-top: var(--space-xs);
  padding: 0.5rem 0.75rem;
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}
.cliq-value {
  font-weight: 800;
  letter-spacing: 0.04em;
  overflow-wrap: anywhere;
}
.cliq-copy {
  flex: 0 0 auto;
  padding: 0.25rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  background: var(--color-bg);
  color: var(--color-cta);
  font-size: var(--fs-xs);
  font-weight: 700;
}
.cliq-notice {
  display: flex;
  align-items: flex-start;
  gap: var(--space-sm);
  margin-bottom: var(--space-md);
  padding: var(--space-md);
  border-radius: var(--radius-md);
  background: var(--color-cta-light);
  color: var(--color-text-primary);
  font-size: var(--fs-sm);
  line-height: 1.7;
}
.cliq-notice p {
  margin: 0;
}
.cliq-notice--warning {
  border: 1px solid rgba(245, 158, 11, 0.4);
  background: rgba(245, 158, 11, 0.1);
}
.cliq-notice--warning strong {
  display: block;
  margin-bottom: 2px;
}
.cliq-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-sm);
  margin-top: var(--space-lg);
}
</style>
