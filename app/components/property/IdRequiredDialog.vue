<template>
  <Teleport to="body">
    <div v-if="modelValue" class="idreq-overlay" role="presentation" @click.self="cancel">
      <div
        ref="dialog"
        class="idreq-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="id-required-title"
        tabindex="-1"
        @keydown="handleKeydown"
      >
        <span class="idreq-icon"><MaskanIcon name="shield" size="40px" /></span>
        <h3 id="id-required-title" class="idreq-title">{{ $t('id_docs.required_title') }}</h3>
        <p class="idreq-desc">{{ $t('id_docs.required_desc') }}</p>
        <div class="idreq-actions">
          <button type="button" class="btn btn-ghost" @click="cancel">
            {{ $t('common.cancel') }}
          </button>
          <button type="button" class="btn btn-primary" @click="emit('verify')">
            {{ $t('id_docs.add') }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
const props = defineProps<{
  modelValue: boolean
  /** Focus target on cancel when the opener lost focus (e.g. a button disabled while a request ran). */
  returnFocusTo?: HTMLElement | null
}>()
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  verify: []
}>()

const dialog = ref<HTMLElement | null>(null)
let trigger: HTMLElement | null = null

watch(
  () => props.modelValue,
  async (open) => {
    if (!open) return
    if (import.meta.client) trigger = document.activeElement as HTMLElement | null
    await nextTick()
    dialog.value?.focus()
  },
)

function cancel() {
  emit('update:modelValue', false)
  nextTick(() => {
    const target = trigger && trigger !== document.body && trigger.isConnected ? trigger : props.returnFocusTo
    target?.focus()
  })
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    cancel()
    return
  }
  if (event.key !== 'Tab' || !dialog.value) return

  const focusable = Array.from(
    dialog.value.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  )
  if (!focusable.length) {
    event.preventDefault()
    dialog.value.focus()
    return
  }

  const first = focusable[0]!
  const last = focusable[focusable.length - 1]!
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}
</script>

<style scoped>
.idreq-overlay {
  position: fixed;
  inset: 0;
  z-index: 1200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-md);
  background: rgba(4, 12, 24, 0.72);
  backdrop-filter: blur(5px);
}

.idreq-modal {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-sm);
  width: 100%;
  max-width: 390px;
  padding: var(--space-xl);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  outline: none;
  background: var(--color-surface);
  box-shadow: var(--shadow-lg);
  text-align: center;
}

.idreq-icon {
  color: var(--color-cta);
}
.idreq-title {
  margin: 0;
  color: var(--color-text-primary);
  font-size: var(--fs-lg);
}
.idreq-desc {
  margin: 0 0 var(--space-sm);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: 1.7;
}

.idreq-actions {
  display: flex;
  gap: var(--space-sm);
  width: 100%;
}

.idreq-actions .btn {
  flex: 1;
}
</style>
