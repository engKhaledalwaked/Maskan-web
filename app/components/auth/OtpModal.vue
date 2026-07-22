<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div v-if="modelValue" class="otp-overlay" @click.self="onClose">
        <div
          ref="cardEl"
          class="otp-card"
          role="dialog"
          aria-modal="true"
          aria-labelledby="otp-dialog-title"
          aria-describedby="otp-dialog-description"
          tabindex="-1"
          @keydown="onDialogKeydown"
        >
          <button v-if="dismissible" type="button" class="otp-close" :aria-label="$t('common.close')" @click="onClose">✕</button>

          <div class="otp-header">
            <div class="otp-icon">
              <MaskanIcon :name="channel === 'phone' ? 'send' : 'globe'" size="32px" />
            </div>
            <h2 id="otp-dialog-title" class="otp-title">{{ title || $t('otp.title') }}</h2>
            <p id="otp-dialog-description" class="otp-subtitle">
              {{ $t('otp.sent_to') }}
              <strong dir="ltr">{{ maskedTarget }}</strong>
            </p>
          </div>

          <div class="otp-inputs" dir="ltr" @paste="onPaste">
            <input
              v-for="(_, index) in 6"
              :key="index"
              :ref="el => bindInput(el as HTMLInputElement | null, index)"
              v-model="digits[index]"
              class="otp-input"
              type="text"
              inputmode="numeric"
              autocomplete="one-time-code"
              maxlength="1"
              :aria-label="$t('otp.digit_n', { n: index + 1 })"
              :disabled="isVerifying"
              @input="onDigitInput(index, $event)"
              @keydown="onKeyDown(index, $event)"
              @focus="($event.target as HTMLInputElement).select()"
            />
          </div>

          <p v-if="errorMessage" class="otp-error" role="alert">{{ errorMessage }}</p>

          <div class="otp-actions">
            <button
              type="button"
              class="btn btn-primary btn-block"
              :disabled="!isComplete || isVerifying"
              @click="submit"
            >
              {{ isVerifying ? $t('otp.verifying') : $t('otp.verify') }}
            </button>

            <div class="otp-resend">
              <span v-if="cooldown > 0" class="otp-cooldown">
                {{ $t('otp.resend_in', { seconds: cooldown }) }}
              </span>
              <button
                v-else
                type="button"
                class="btn btn-link"
                :disabled="isResending"
                @click="resend"
              >
                {{ isResending ? $t('otp.resending') : $t('otp.resend') }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
interface Props {
  modelValue: boolean
  identifier: string
  channel: 'phone' | 'email'
  purpose: 'registration' | 'password_change' | 'password_reset' | 'phone_change' | 'email_change'
  title?: string
  dismissible?: boolean
  resendCooldownSeconds?: number
}

const props = withDefaults(defineProps<Props>(), {
  dismissible: true,
  resendCooldownSeconds: 60,
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  verified: [payload: { otpId: string; target: string; code: string }]
  cancel: []
}>()

const digits = ref<string[]>(Array.from({ length: 6 }, () => ''))
const inputs: (HTMLInputElement | null)[] = []
const cardEl = ref<HTMLElement>()
const isVerifying = ref(false)
const isResending = ref(false)
const errorMessage = ref('')
const cooldown = ref(props.resendCooldownSeconds)
let cooldownTimer: ReturnType<typeof setInterval> | null = null
let previouslyFocused: HTMLElement | null = null

const isComplete = computed(() => digits.value.every((d) => /^\d$/.test(d)))

const maskedTarget = computed(() => {
  const value = props.identifier || ''
  if (props.channel === 'email') {
    const [name, domain] = value.split('@')
    if (!domain) return value
    const localPart = name || ''
    const visible = localPart.slice(0, 2)
    return `${visible}${'*'.repeat(Math.max(0, localPart.length - 2))}@${domain}`
  }
  // phone — keep last 3 digits visible
  const trimmed = value.replace(/\s/g, '')
  if (trimmed.length <= 4) return trimmed
  return trimmed.slice(0, -3).replace(/\d/g, '*') + trimmed.slice(-3)
})

function bindInput(el: HTMLInputElement | null, index: number) {
  inputs[index] = el
}

function startCooldown() {
  cooldown.value = props.resendCooldownSeconds
  if (cooldownTimer) clearInterval(cooldownTimer)
  cooldownTimer = setInterval(() => {
    cooldown.value -= 1
    if (cooldown.value <= 0) {
      cooldown.value = 0
      if (cooldownTimer) {
        clearInterval(cooldownTimer)
        cooldownTimer = null
      }
    }
  }, 1000)
}

function focusInput(index: number) {
  inputs[index]?.focus()
}

function onDigitInput(index: number, event: Event) {
  const input = event.target as HTMLInputElement
  const value = input.value.replace(/[^\d]/g, '').slice(-1)
  digits.value[index] = value
  errorMessage.value = ''
  if (value && index < 5) focusInput(index + 1)
  if (isComplete.value) submit()
}

function onKeyDown(index: number, event: KeyboardEvent) {
  if (event.key === 'Backspace' && !digits.value[index] && index > 0) {
    focusInput(index - 1)
  } else if (event.key === 'ArrowLeft' && index > 0) {
    focusInput(index - 1)
  } else if (event.key === 'ArrowRight' && index < 5) {
    focusInput(index + 1)
  }
}

function onDialogKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    onClose()
    return
  }
  if (event.key !== 'Tab' || !cardEl.value) return

  const focusable = Array.from(cardEl.value.querySelectorAll<HTMLElement>(
    'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
  )).filter((element) => element.offsetParent !== null)
  if (!focusable.length) {
    event.preventDefault()
    cardEl.value.focus()
    return
  }

  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last?.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first?.focus()
  }
}

function onPaste(event: ClipboardEvent) {
  const text = event.clipboardData?.getData('text') || ''
  const cleaned = text.replace(/[^\d]/g, '').slice(0, 6)
  if (!cleaned) return
  event.preventDefault()
  cleaned.split('').forEach((digit, i) => {
    digits.value[i] = digit
  })
  if (cleaned.length === 6) submit()
  else focusInput(cleaned.length)
}

async function submit() {
  if (!isComplete.value || isVerifying.value) return
  isVerifying.value = true
  errorMessage.value = ''

  const code = digits.value.join('')

  try {
    const response = await $fetch<any>('/api/auth/otp/verify', {
      method: 'POST',
      body: {
        identifier: props.identifier,
        channel: props.channel,
        purpose: props.purpose,
        code,
      },
    })

    if (!response.success) {
      errorMessage.value = response.error?.message || 'الرمز غير صحيح'
      digits.value = Array.from({ length: 6 }, () => '')
      focusInput(0)
      return
    }

    emit('verified', {
      otpId: response.data?.otpId,
      target: response.data?.target || props.identifier,
      code,
    })
  } catch (err: any) {
    errorMessage.value = err?.data?.error?.message || 'تعذّر التحقق من الرمز'
  } finally {
    isVerifying.value = false
  }
}

async function resend() {
  if (isResending.value || cooldown.value > 0) return
  isResending.value = true
  errorMessage.value = ''
  try {
    const response = await $fetch<any>('/api/auth/otp/send', {
      method: 'POST',
      body: {
        identifier: props.identifier,
        channel: props.channel,
        purpose: props.purpose,
      },
    })
    if (!response.success) {
      errorMessage.value = response.error?.message || 'تعذّر إعادة الإرسال'
      return
    }
    digits.value = Array.from({ length: 6 }, () => '')
    focusInput(0)
    startCooldown()
  } catch (err: any) {
    errorMessage.value = err?.data?.error?.message || 'تعذّر إعادة الإرسال'
  } finally {
    isResending.value = false
  }
}

function onClose() {
  if (!props.dismissible || isVerifying.value) return
  emit('cancel')
  emit('update:modelValue', false)
}

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      previouslyFocused = document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
      digits.value = Array.from({ length: 6 }, () => '')
      errorMessage.value = ''
      startCooldown()
      nextTick(() => focusInput(0))
    } else {
      if (cooldownTimer) {
        clearInterval(cooldownTimer)
        cooldownTimer = null
      }
      previouslyFocused?.focus()
      previouslyFocused = null
    }
  },
)

onBeforeUnmount(() => {
  if (cooldownTimer) clearInterval(cooldownTimer)
})
</script>

<style scoped>
.otp-overlay {
  position: fixed;
  inset: 0;
  background: rgba(11, 43, 86, 0.55);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: var(--space-md);
}

.otp-card {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: var(--space-xl);
  width: 100%;
  max-width: 420px;
  box-shadow: var(--shadow-xl);
  position: relative;
}

.otp-close {
  position: absolute;
  top: var(--space-md);
  inset-inline-end: var(--space-md);
  background: transparent;
  border: none;
  font-size: 1.25rem;
  color: var(--color-text-tertiary);
  cursor: pointer;
}

.otp-header {
  text-align: center;
  margin-bottom: var(--space-xl);
}

.otp-icon {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  margin: 0 auto var(--space-md);
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 107, 53, 0.12);
  color: var(--color-cta);
}

.otp-title {
  font-size: var(--fs-xl);
  font-weight: 700;
  color: var(--color-text-primary);
  margin: 0 0 var(--space-xs);
}

.otp-subtitle {
  font-size: var(--fs-sm);
  color: var(--color-text-secondary);
  margin: 0;
}

.otp-inputs {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: var(--space-xs);
  margin-bottom: var(--space-md);
}

.otp-input {
  width: 100%;
  aspect-ratio: 1;
  text-align: center;
  font-size: var(--fs-2xl);
  font-weight: 700;
  border-radius: var(--radius-md);
  border: 2px solid var(--color-border);
  background: var(--color-bg);
  color: var(--color-text-primary);
  transition: border-color var(--transition-fast), background var(--transition-fast);
}

.otp-input:focus {
  outline: none;
  border-color: var(--color-cta);
  background: var(--color-surface);
}

.otp-error {
  color: var(--color-error);
  font-size: var(--fs-sm);
  font-weight: 600;
  text-align: center;
  margin: 0 0 var(--space-md);
}

.otp-actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.otp-resend {
  text-align: center;
  font-size: var(--fs-sm);
}

.otp-cooldown {
  color: var(--color-text-tertiary);
}

.btn-link {
  background: none;
  border: none;
  color: var(--color-cta);
  font-weight: 700;
  cursor: pointer;
  padding: 0;
}

.btn-link:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.2s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}
</style>
