<template>
  <Teleport to="body">
    <div v-if="modelValue" class="modal-overlay" @click.self="close" @keydown.esc="close">
      <section class="modal-content" role="dialog" aria-modal="true" aria-labelledby="account-info-title">
        <button type="button" autofocus class="modal-close" :aria-label="$t('common.close')" @click="close">✕</button>
        <h2 id="account-info-title" class="modal-title">{{ $t('account_page.account_info') }}</h2>

        <!-- Phone -->
        <div class="info-row">
          <label class="form-label">{{ $t('auth.phone') }}</label>
          <div v-if="!editingPhone" class="info-value-row">
            <span class="info-value" dir="ltr">+962{{ phone || '—' }}</span>
            <button v-if="email" type="button" class="btn-link" @click="startEditPhone">
              {{ $t('common.edit') }}
            </button>
            <span v-else class="info-hint">{{ $t('account_actions.phone_change_requires_email') }}</span>
          </div>
          <div v-else class="info-edit-stack">
            <p class="info-helper">{{ $t('account_actions.change_phone_otp_intro') }}</p>
            <input
              v-model="newPhone"
              type="tel"
              class="form-input"
              dir="ltr"
              placeholder="7XXXXXXXX"
              maxlength="9"
              inputmode="numeric"
              autocomplete="tel"
            />
            <div class="info-edit-actions">
              <button type="button" class="btn btn-ghost" @click="cancelEditPhone">{{ $t('common.cancel') }}</button>
              <button
                type="button"
                class="btn btn-primary"
                :disabled="!isNewPhoneValid || loading"
                @click="requestPhoneChange"
              >
                {{ loading ? $t('common.saving') : $t('common.save') }}
              </button>
            </div>
          </div>
        </div>

        <!-- Email -->
        <div class="info-row">
          <label class="form-label">{{ $t('auth.email') }}</label>
          <div v-if="email && !editingEmail" class="info-value-row">
            <span class="info-value" dir="ltr">{{ email }}</span>
            <button type="button" class="btn-link" @click="startEditEmail">
              {{ $t('common.edit') }}
            </button>
          </div>
          <div v-else class="info-edit-stack">
            <p v-if="!email" class="info-helper">{{ $t('account_page.add_email_prompt') }}</p>
            <p v-else class="info-helper">{{ $t('account_actions.change_email_otp_intro') }}</p>
            <input
              v-model="newEmail"
              type="email"
              class="form-input"
              dir="ltr"
              placeholder="example@mail.com"
              autocomplete="email"
            />
            <div class="info-edit-actions">
              <button v-if="editingEmail" type="button" class="btn btn-ghost" @click="cancelEditEmail">
                {{ $t('common.cancel') }}
              </button>
              <button
                type="button"
                class="btn btn-primary"
                :disabled="!isNewEmailValid || loading"
                @click="requestEmailChange"
              >
                {{ loading ? $t('common.saving') : $t('common.save') }}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  </Teleport>

  <OtpModal
    v-model="otpOpen"
    :identifier="otp.identifier"
    :channel="otp.channel"
    :purpose="otp.action === 'phone' ? 'phone_change' : 'email_change'"
    :title="
      otp.action === 'phone' ? $t('account_actions.change_phone_success') : $t('account_actions.change_email_success')
    "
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
  error: [message: string]
}>()

const { t } = useI18n()
const { requestOtp, changePhoneWithOtp, changeEmailWithOtp } = useAuth()

const newPhone = ref('')
const newEmail = ref(props.email)
const editingPhone = ref(false)
const editingEmail = ref(false)
const loading = ref(false)
const otpOpen = ref(false)
// The phone change is confirmed by an emailed code and vice versa.
const otp = reactive<{ action: 'phone' | 'email'; identifier: string; channel: 'phone' | 'email' }>({
  action: 'phone',
  identifier: '',
  channel: 'email',
})

const isNewPhoneValid = computed(() => /^[0-9]{9}$/.test(newPhone.value))
const isNewEmailValid = computed(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail.value))

watch(
  () => props.email,
  (email) => {
    newEmail.value = email
  },
)

function close() {
  emit('update:modelValue', false)
}

function startEditPhone() {
  if (!props.email) {
    emit('error', t('account_actions.phone_change_requires_email'))
    return
  }
  newPhone.value = props.phone || ''
  editingPhone.value = true
}

function cancelEditPhone() {
  editingPhone.value = false
  newPhone.value = props.phone || ''
}

function startEditEmail() {
  newEmail.value = props.email || ''
  editingEmail.value = true
}

function cancelEditEmail() {
  editingEmail.value = false
  newEmail.value = props.email || ''
}

async function requestPhoneChange() {
  if (!isNewPhoneValid.value || !props.email || loading.value) return
  await requestCode('phone', props.email, 'email')
}

async function requestEmailChange() {
  if (!isNewEmailValid.value || !props.phone || loading.value) return
  await requestCode('email', `+962${props.phone}`, 'phone')
}

async function requestCode(action: 'phone' | 'email', identifier: string, channel: 'phone' | 'email') {
  loading.value = true
  const result = await requestOtp(identifier, channel, action === 'phone' ? 'phone_change' : 'email_change')
  loading.value = false
  if (!result.success) {
    emit('error', result.error || t('otp.send_failed'))
    return
  }
  Object.assign(otp, { action, identifier, channel })
  otpOpen.value = true
}

async function onOtpVerified(payload: { code: string }) {
  otpOpen.value = false
  loading.value = true
  const isPhone = otp.action === 'phone'
  const result = isPhone
    ? await changePhoneWithOtp({ newPhone: newPhone.value, code: payload.code })
    : await changeEmailWithOtp({ newEmail: newEmail.value, code: payload.code })
  loading.value = false

  if (!result.success) {
    emit('error', result.error || t('account_page.profile_error'))
    return
  }
  if (isPhone) editingPhone.value = false
  else editingEmail.value = false
  emit('saved', t(isPhone ? 'account_actions.change_phone_success' : 'account_actions.change_email_success'))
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

.info-row {
  margin-bottom: var(--space-lg);
}

.info-value {
  padding: 0.75rem 1rem;
  background: var(--color-bg);
  border-radius: var(--radius-sm);
  color: var(--color-text-primary);
  font-weight: 500;
}

.info-value-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  padding: 0.75rem 1rem;
  background: var(--color-bg);
  border-radius: var(--radius-sm);
}

.info-edit-stack {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.info-helper {
  font-size: var(--fs-xs);
  color: var(--color-text-tertiary);
  margin: 0;
}

.info-edit-actions {
  display: flex;
  gap: var(--space-sm);
  justify-content: flex-end;
}

.info-hint {
  font-size: var(--fs-xs);
  color: var(--color-text-tertiary);
}

.btn-link {
  background: transparent;
  border: none;
  color: var(--color-cta);
  font-weight: 600;
  cursor: pointer;
  font-size: var(--fs-sm);
  padding: 0;
}
</style>
