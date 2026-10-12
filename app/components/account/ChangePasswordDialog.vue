<template>
  <Teleport to="body">
    <div v-if="modelValue" class="modal-overlay" @click.self="close" @keydown.esc="close">
      <section class="modal-content" role="dialog" aria-modal="true" aria-labelledby="change-password-title">
        <button type="button" autofocus class="modal-close" :aria-label="$t('common.close')" @click="close">✕</button>
        <h2 id="change-password-title" class="modal-title">{{ $t('account_page.change_password') }}</h2>

        <p class="info-helper">{{ $t('account_actions.change_password_otp_intro') }}</p>

        <div class="form-group">
          <label class="form-label">{{ $t('account_page.current_password') }}</label>
          <input v-model="form.current" type="password" class="form-input" autocomplete="current-password" />
        </div>
        <div class="form-group">
          <label class="form-label">{{ $t('account_page.new_password') }}</label>
          <input v-model="form.newPw" type="password" class="form-input" autocomplete="new-password" />
        </div>
        <div class="form-group">
          <label class="form-label">{{ $t('account_page.confirm_new_password') }}</label>
          <input v-model="form.confirm" type="password" class="form-input" autocomplete="new-password" />
        </div>

        <div v-if="error" class="status-message error">{{ error }}</div>

        <button
          type="button"
          class="btn btn-primary btn-block"
          :disabled="!isFormValid || loading"
          @click="requestCode"
        >
          {{ loading ? $t('common.saving') : $t('common.confirm') }}
        </button>
      </section>
    </div>
  </Teleport>

  <OtpModal
    v-model="otpOpen"
    :identifier="otpTarget.identifier"
    :channel="otpTarget.channel"
    purpose="password_change"
    :title="$t('account_page.change_password')"
    :dismissible="!loading"
    @verified="onOtpVerified"
    @cancel="onOtpCancelled"
  />
</template>

<script setup lang="ts">
const props = defineProps<{
  modelValue: boolean
  /** Local 9-digit number without the +962 prefix. */
  phone: string
  email: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  saved: [message: string]
}>()

const { t } = useI18n()
const { requestOtp, changePasswordWithOtp } = useAuth()

const form = reactive({ current: '', newPw: '', confirm: '' })
const error = ref('')
const loading = ref(false)
const otpOpen = ref(false)
const otpTarget = reactive<{ identifier: string; channel: 'phone' | 'email' }>({ identifier: '', channel: 'phone' })

const isFormValid = computed(
  () =>
    form.current.length >= 8 &&
    form.newPw.length >= 8 &&
    form.newPw === form.confirm &&
    /[a-z]/.test(form.newPw) &&
    /[A-Z]/.test(form.newPw) &&
    /\d/.test(form.newPw) &&
    /[^A-Za-z0-9]/.test(form.newPw),
)

function close() {
  if (loading.value) return
  emit('update:modelValue', false)
  form.current = ''
  form.newPw = ''
  form.confirm = ''
  error.value = ''
}

async function requestCode() {
  if (!isFormValid.value || loading.value) return
  error.value = ''
  const identifier = props.phone ? `+962${props.phone}` : props.email
  if (!identifier) {
    error.value = t('account_actions.email_change_requires_phone')
    return
  }
  const channel = props.phone ? 'phone' : 'email'

  loading.value = true
  const result = await requestOtp(identifier, channel, 'password_change')
  loading.value = false
  if (!result.success) {
    error.value = result.error || t('otp.send_failed')
    return
  }

  otpTarget.identifier = identifier
  otpTarget.channel = channel
  otpOpen.value = true
}

async function onOtpVerified(payload: { code: string }) {
  otpOpen.value = false
  loading.value = true
  const result = await changePasswordWithOtp({
    currentPassword: form.current,
    newPassword: form.newPw,
    code: payload.code,
  })
  loading.value = false
  if (result.success) {
    emit('saved', t('account_actions.change_password_success'))
    close()
  } else {
    error.value = result.error || t('account_page.profile_error')
  }
}

function onOtpCancelled() {
  otpOpen.value = false
  loading.value = false
}
</script>

<style scoped>
.modal-title {
  font-size: var(--fs-xl);
  font-weight: 700;
  text-align: center;
  margin-bottom: var(--space-xl);
  color: var(--color-text-primary);
}

.info-helper {
  font-size: var(--fs-xs);
  color: var(--color-text-tertiary);
  margin: 0;
}

.status-message {
  background: rgba(16, 185, 129, 0.12);
  color: var(--color-success);
  border: 1px solid rgba(16, 185, 129, 0.25);
  padding: var(--space-md);
  border-radius: var(--radius-md);
  margin-bottom: var(--space-md);
  font-size: var(--fs-sm);
  font-weight: 700;
}

.status-message.error {
  background: rgba(239, 68, 68, 0.12);
  color: var(--color-error);
  border-color: rgba(239, 68, 68, 0.25);
}
</style>
