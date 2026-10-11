<template>
  <div class="auth-page">
    <div class="auth-container container-sm">
      <NuxtLink :to="localePath('/auth/host-login')" class="auth-back" id="host-reg-back"
        >{{ backArrow }} {{ $t('common.back') }}</NuxtLink
      >

      <div class="auth-logo">
        <span class="auth-logo-icon">
          <BrandLogo size="56px" />
        </span>
        <span class="auth-logo-text">{{ $t('app.name') }}</span>
      </div>
      <div class="host-badge">{{ $t('auth.host_register_title') }}</div>
      <h1 class="auth-title" id="host-register-title">{{ $t('auth.register_title') }}</h1>

      <div v-if="hostRequestSent" class="pending-state">
        <MaskanIcon name="check" size="56px" />
        <h1>{{ $t('auth.host_request_pending_title') }}</h1>
        <p>{{ $t('auth.host_request_pending_desc') }}</p>
        <NuxtLink :to="localePath('/')" class="btn btn-primary btn-block">
          {{ $t('auth.back_to_home') }}
        </NuxtLink>
      </div>

      <form v-else @submit.prevent="handleRegister" class="auth-form" id="host-register-form">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="h-first-name">{{ $t('auth.first_name') }}</label>
            <input id="h-first-name" v-model="form.firstName" type="text" class="form-input" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="h-last-name">{{ $t('auth.last_name') }}</label>
            <input id="h-last-name" v-model="form.lastName" type="text" class="form-input" required />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="h-phone">{{ $t('auth.phone') }}</label>
          <div class="phone-input-wrapper">
            <span class="phone-prefix">🇯🇴 +962</span>
            <input
              id="h-phone"
              v-model="form.phone"
              type="tel"
              class="form-input phone-input"
              placeholder="7XXXXXXXX"
              dir="ltr"
              maxlength="9"
              required
            />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="h-email">{{ $t('auth.email_optional') }}</label>
          <input id="h-email" v-model="form.email" type="email" class="form-input" dir="ltr" />
        </div>

        <!-- ID Photos -->
        <div class="form-group">
          <label class="form-label">{{ $t('auth.id_front') }}</label>
          <div
            class="upload-area"
            role="button"
            tabindex="0"
            @click="idFrontInput?.click()"
            @keydown.enter.prevent="idFrontInput?.click()"
            :class="{ uploaded: idFrontPreview }"
          >
            <img v-if="idFrontPreview" :src="idFrontPreview" class="upload-preview" />
            <template v-else>
              <span class="upload-icon">
                <MaskanIcon name="image" size="32px" />
              </span>
              <span class="upload-text">{{ $t('auth.upload_image') }}</span>
              <span class="upload-hint">{{ $t('auth.upload_hint') }}</span>
            </template>
          </div>
          <input ref="idFrontInput" type="file" accept="image/*" class="hidden-input" @change="onIdFront" />
        </div>

        <div class="form-group">
          <label class="form-label">{{ $t('auth.id_back') }}</label>
          <div
            class="upload-area"
            role="button"
            tabindex="0"
            @click="idBackInput?.click()"
            @keydown.enter.prevent="idBackInput?.click()"
            :class="{ uploaded: idBackPreview }"
          >
            <img v-if="idBackPreview" :src="idBackPreview" class="upload-preview" />
            <template v-else>
              <span class="upload-icon">
                <MaskanIcon name="image" size="32px" />
              </span>
              <span class="upload-text">{{ $t('auth.upload_image') }}</span>
              <span class="upload-hint">{{ $t('auth.upload_hint') }}</span>
            </template>
          </div>
          <input ref="idBackInput" type="file" accept="image/*" class="hidden-input" @change="onIdBack" />
        </div>

        <!-- Password -->
        <div class="form-group">
          <label class="form-label" for="h-password">{{ $t('auth.password') }}</label>
          <input id="h-password" v-model="form.password" type="password" class="form-input" required />
          <div class="password-rules">
            <div v-for="rule in passwordRules" :key="rule.key" class="password-rule" :class="{ valid: rule.valid }">
              <span class="rule-icon">{{ rule.valid ? '✓' : '○' }}</span>
              {{ $t(`password_rules.${rule.key}`) }}
            </div>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="h-confirm">{{ $t('auth.confirm_password') }}</label>
          <input id="h-confirm" v-model="form.confirmPassword" type="password" class="form-input" required />
        </div>

        <div class="form-group">
          <label class="checkbox-wrapper" id="host-terms">
            <input type="checkbox" v-model="form.agreeTerms" required />
            <span
              >{{ $t('auth.agree_terms') }}
              <a href="#" @click.prevent class="terms-link">{{ $t('auth.terms_conditions') }}</a></span
            >
          </label>
        </div>

        <div v-if="apiError" class="auth-error">{{ apiError }}</div>

        <button
          type="submit"
          class="btn btn-primary btn-block btn-lg"
          id="host-register-submit"
          :disabled="!canSubmit || loading"
        >
          {{ loading ? $t('common.loading') : $t('auth.host_request_btn') }}
        </button>

        <p class="auth-switch">
          {{ $t('auth.have_account') }}
          <NuxtLink :to="localePath('/auth/host-login')">{{ $t('auth.login_btn') }}</NuxtLink>
        </p>
      </form>
    </div>

    <OtpModal
      v-model="otpModalOpen"
      :identifier="otpIdentifier"
      :channel="otpChannel"
      purpose="registration"
      :title="otpChannel === 'phone' ? $t('otp.title_phone') : $t('otp.title_email')"
      :dismissible="!loading"
      @verified="onOtpVerified"
      @cancel="onOtpCancelled"
    />
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  layout: false,
  middleware: 'guest',
})

const { t, locale } = useI18n()
const localePath = useLocalePath()
const { requestOtp } = useAuth()

useHead({ title: () => `${t('auth.host_register_title')} — ${t('app.name')}` })

const form = reactive({
  firstName: '',
  lastName: '',
  phone: '',
  email: '',
  password: '',
  confirmPassword: '',
  agreeTerms: false,
})
const loading = ref(false)
const apiError = ref('')
const hostRequestSent = ref(false)
const idFrontPreview = ref<string | null>(null)
const idBackPreview = ref<string | null>(null)
const idFrontFile = ref<File | null>(null)
const idBackFile = ref<File | null>(null)
const idFrontInput = ref<HTMLInputElement>()
const idBackInput = ref<HTMLInputElement>()
const backArrow = computed(() => (locale.value === 'ar' ? '→' : '←'))

const otpModalOpen = ref(false)
const otpChannel = ref<'phone' | 'email'>('phone')
const otpIdentifier = ref('')

function fullPhone() {
  return `+962${form.phone.replace(/^0/, '')}`
}

const passwordRules = computed(() => [
  { key: 'min_length', valid: form.password.length >= 8 },
  { key: 'uppercase', valid: /[A-Z]/.test(form.password) },
  { key: 'lowercase', valid: /[a-z]/.test(form.password) },
  { key: 'number', valid: /[0-9]/.test(form.password) },
  { key: 'symbol', valid: /[^A-Za-z0-9]/.test(form.password) },
])

const onIdFront = (e: Event) =>
  handleFileUpload(e, (url, file) => {
    idFrontPreview.value = url
    idFrontFile.value = file
  })
const onIdBack = (e: Event) =>
  handleFileUpload(e, (url, file) => {
    idBackPreview.value = url
    idBackFile.value = file
  })

const canSubmit = computed(
  () =>
    form.firstName &&
    form.lastName &&
    form.phone.length >= 9 &&
    form.password.length >= 8 &&
    form.password === form.confirmPassword &&
    form.agreeTerms &&
    idFrontFile.value &&
    idBackFile.value,
)

const handleFileUpload = (e: Event, cb: (url: string, file: File) => void) => {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (file.size > 5 * 1024 * 1024) {
    apiError.value = t('auth.image_too_large')
    return
  }
  const reader = new FileReader()
  reader.onload = () => cb(reader.result as string, file)
  reader.readAsDataURL(file)
}

const handleRegister = async () => {
  if (!canSubmit.value) return
  apiError.value = ''
  await sendOtpAndOpen('phone', fullPhone())
}

async function sendOtpAndOpen(channel: 'phone' | 'email', identifier: string) {
  loading.value = true
  const result = await requestOtp(identifier, channel, 'registration')
  loading.value = false
  if (!result.success) {
    apiError.value = result.error || t('otp.send_failed')
    return
  }
  otpChannel.value = channel
  otpIdentifier.value = identifier
  otpModalOpen.value = true
}

async function onOtpVerified() {
  otpModalOpen.value = false
  if (otpChannel.value === 'phone' && form.email) {
    await sendOtpAndOpen('email', form.email)
    return
  }
  await submitHostRequest()
}

function onOtpCancelled() {
  otpModalOpen.value = false
}

async function submitHostRequest() {
  loading.value = true
  apiError.value = ''
  try {
    const formData = new FormData()
    formData.append('firstName', form.firstName)
    formData.append('lastName', form.lastName)
    formData.append('phone', form.phone)
    formData.append('email', form.email)
    formData.append('password', form.password)
    formData.append('idFront', idFrontFile.value!)
    formData.append('idBack', idBackFile.value!)

    const response = await $fetch<any>('/api/host-requests', {
      method: 'POST',
      body: formData,
    })

    if (!response.success) {
      apiError.value = response.error?.message || t('auth.host_request_failed')
      return
    }

    hostRequestSent.value = true
  } catch (error: any) {
    apiError.value = error?.data?.error?.message || error?.statusMessage || t('auth.host_request_failed')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  background: var(--color-bg);
  padding: var(--space-xl) var(--space-lg);
  display: flex;
  justify-content: center;
}
.auth-container {
  width: 100%;
}
.auth-back {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  margin-bottom: var(--space-lg);
}
.auth-logo {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-sm);
  margin-bottom: var(--space-sm);
}
.auth-logo-icon {
  font-size: 2.5rem;
}
.auth-logo-text {
  font-size: var(--fs-2xl);
  font-weight: 800;
  color: var(--color-primary);
}
.host-badge {
  text-align: center;
  background: var(--color-cta-light);
  color: var(--color-cta);
  padding: 0.35rem 1rem;
  border-radius: var(--radius-full);
  font-size: var(--fs-xs);
  font-weight: 700;
  width: fit-content;
  margin: 0 auto var(--space-lg);
}
.auth-title {
  text-align: center;
  font-size: var(--fs-xl);
  font-weight: 700;
  color: var(--color-text-primary);
  margin-bottom: var(--space-xl);
}
.auth-form {
  display: flex;
  flex-direction: column;
}
.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-md);
}
.phone-input-wrapper {
  display: flex;
  align-items: center;
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow: hidden;
  background: var(--color-surface);
}
.phone-input-wrapper:focus-within {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(11, 43, 86, 0.1);
}
.phone-prefix {
  padding: 0.85rem 0.75rem;
  background: var(--color-bg);
  border-inline-end: 1px solid var(--color-border);
  font-weight: 600;
  font-size: var(--fs-sm);
  color: var(--color-text-secondary);
  white-space: nowrap;
}
.phone-input {
  border: none !important;
  box-shadow: none !important;
}
.password-rules {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs) var(--space-md);
  margin-top: var(--space-sm);
}
.password-rule {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: var(--fs-xs);
  color: var(--color-text-tertiary);
}
.password-rule.valid {
  color: var(--color-success);
}
.rule-icon {
  font-size: 10px;
  width: 14px;
  text-align: center;
}
.terms-link {
  color: var(--color-cta);
  font-weight: 600;
}
.auth-switch {
  text-align: center;
  font-size: var(--fs-sm);
  color: var(--color-text-secondary);
  margin-top: var(--space-lg);
}
.auth-switch a {
  color: var(--color-cta);
  font-weight: 600;
}
.hidden-input {
  display: none;
}

.pending-state {
  display: grid;
  gap: var(--space-md);
  justify-items: center;
  text-align: center;
  color: var(--color-text-primary);
}

.pending-state p {
  color: var(--color-text-secondary);
  line-height: 1.8;
}

.auth-error {
  background: rgba(239, 68, 68, 0.12);
  border: 1px solid rgba(239, 68, 68, 0.3);
  color: var(--color-error);
  padding: var(--space-md);
  border-radius: var(--radius-md);
  margin-bottom: var(--space-md);
  text-align: center;
  font-size: var(--fs-sm);
}

.upload-area {
  border: 2px dashed var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-xl);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-xs);
  cursor: pointer;
  transition: all var(--transition-fast);
  background: var(--color-surface);
  min-height: 120px;
  overflow: hidden;
}
.upload-area:hover {
  border-color: var(--color-primary);
  background: var(--color-surface-hover);
}
.upload-area.uploaded {
  padding: 0;
  border-style: solid;
  border-color: var(--color-success);
}
.upload-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.upload-text {
  font-weight: 600;
  color: var(--color-text-primary);
  font-size: var(--fs-sm);
}
.upload-hint {
  font-size: var(--fs-xs);
  color: var(--color-text-tertiary);
}
.upload-preview {
  width: 100%;
  height: 160px;
  object-fit: cover;
}

@media (max-width: 560px) {
  .form-row {
    grid-template-columns: 1fr;
    gap: 0;
  }
}
</style>
