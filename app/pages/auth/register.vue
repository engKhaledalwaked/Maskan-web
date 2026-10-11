<template>
  <div class="auth-page">
    <div class="auth-container container-sm" aria-labelledby="register-title">
      <NuxtLink :to="loginTarget" class="auth-back" id="register-back"
        >{{ backArrow }} {{ $t('common.back') }}</NuxtLink
      >

      <div class="auth-logo">
        <span class="auth-logo-icon">
          <BrandLogo size="56px" />
        </span>
        <span class="auth-logo-text">{{ $t('app.name') }}</span>
      </div>

      <h1 class="auth-title" id="register-title">{{ $t('auth.register_title') }}</h1>

      <ol class="registration-steps" :aria-label="$t('auth.registration_steps')">
        <li :class="{ active: currentStep === 1, done: currentStep > 1 }">
          <span>1</span>{{ $t('auth.step_account') }}
        </li>
        <li :class="{ active: currentStep === 2 }"><span>2</span>{{ $t('auth.step_security') }}</li>
      </ol>

      <form @submit.prevent="handleRegister" class="auth-form" id="register-form">
        <div v-show="currentStep === 1" class="form-step">
          <!-- Names -->
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="first-name">{{ $t('auth.first_name') }}</label>
              <input
                id="first-name"
                v-model.trim="form.firstName"
                type="text"
                class="form-input"
                autocomplete="given-name"
                required
              />
            </div>
            <div class="form-group">
              <label class="form-label" for="last-name">{{ $t('auth.last_name') }}</label>
              <input
                id="last-name"
                v-model.trim="form.lastName"
                type="text"
                class="form-input"
                autocomplete="family-name"
                required
              />
            </div>
          </div>

          <!-- Phone -->
          <div class="form-group">
            <label class="form-label" for="reg-phone">{{ $t('auth.phone') }}</label>
            <div class="phone-input-wrapper">
              <bdi class="phone-prefix">+962</bdi>
              <input
                id="reg-phone"
                v-model="form.phone"
                type="tel"
                class="form-input phone-input"
                placeholder="7XXXXXXXX"
                dir="ltr"
                maxlength="10"
                inputmode="numeric"
                autocomplete="tel"
                required
              />
            </div>
            <p class="field-hint">{{ $t('auth.phone_verification_hint') }}</p>
          </div>
        </div>

        <div v-show="currentStep === 2" class="form-step">
          <!-- Email (optional) -->
          <div class="form-group">
            <label class="form-label" for="reg-email">{{ $t('auth.email_optional') }}</label>
            <input
              id="reg-email"
              v-model.trim="form.email"
              type="email"
              class="form-input"
              dir="ltr"
              autocomplete="email"
            />
          </div>

          <!-- Password -->
          <div class="form-group">
            <label class="form-label" for="reg-password">{{ $t('auth.password') }}</label>
            <div class="password-wrapper">
              <input
                id="reg-password"
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                class="form-input"
                autocomplete="new-password"
                required
              />
              <button
                type="button"
                class="password-toggle"
                :aria-label="showPassword ? $t('auth.hide_password') : $t('auth.show_password')"
                :aria-pressed="showPassword"
                @click="showPassword = !showPassword"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M2.2 12s3.4-6 9.8-6 9.8 6 9.8 6-3.4 6-9.8 6-9.8-6-9.8-6Z" />
                  <circle cx="12" cy="12" r="2.7" />
                </svg>
              </button>
            </div>
            <div class="password-rules">
              <div v-for="rule in passwordRules" :key="rule.key" class="password-rule" :class="{ valid: rule.valid }">
                <span class="rule-icon">{{ rule.valid ? '✓' : '○' }}</span>
                {{ $t(`password_rules.${rule.key}`) }}
              </div>
            </div>
          </div>

          <!-- Confirm Password -->
          <div class="form-group">
            <label class="form-label" for="reg-confirm">{{ $t('auth.confirm_password') }}</label>
            <input
              id="reg-confirm"
              v-model="form.confirmPassword"
              type="password"
              class="form-input"
              autocomplete="new-password"
              :class="{ 'form-input-error': form.confirmPassword && form.confirmPassword !== form.password }"
              required
            />
          </div>

          <!-- Optional interests -->
          <fieldset class="form-group interests-fieldset">
            <legend class="form-label">{{ $t('auth.interests_optional') }}</legend>
            <div class="account-types">
              <label class="account-type-option" v-for="type in accountTypes" :key="type.value">
                <input type="checkbox" v-model="form.interests" :value="type.value" />
                <span class="account-type-label">
                  <span class="account-type-icon"><MaskanIcon :name="type.icon" size="24px" /></span>
                  {{ $t(type.label) }}
                </span>
              </label>
            </div>
          </fieldset>

          <!-- Terms -->
          <div class="form-group">
            <label class="checkbox-wrapper" id="terms-checkbox">
              <input type="checkbox" v-model="form.agreeTerms" required />
              <span>
                {{ $t('auth.agree_terms') }}
                <button type="button" @click="showTerms = true" class="terms-link">
                  {{ $t('auth.terms_conditions') }}
                </button>
              </span>
            </label>
          </div>
        </div>

        <div v-if="authError || localError" class="auth-error" role="alert">
          {{ localError || authError }}
        </div>

        <div class="registration-actions">
          <button v-if="currentStep === 2" type="button" class="btn btn-secondary btn-lg" @click="currentStep = 1">
            {{ $t('common.back') }}
          </button>
          <button
            type="submit"
            class="btn btn-primary btn-block btn-lg"
            id="register-submit"
            :disabled="currentStep === 1 ? !canContinue : !canSubmit || isLoading || isSendingOtp"
          >
            {{ currentStep === 1 ? $t('common.continue') : submitLabel }}
          </button>
        </div>

        <p class="auth-switch">
          {{ $t('auth.have_account') }}
          <NuxtLink :to="loginTarget">{{ $t('auth.login_btn') }}</NuxtLink>
        </p>
      </form>
    </div>

    <!-- Terms Modal -->
    <Teleport to="body">
      <div v-if="showTerms" class="modal-overlay" @click.self="showTerms = false" @keydown.esc="showTerms = false">
        <div
          class="modal-content terms-modal"
          role="dialog"
          aria-modal="true"
          :aria-label="$t('auth.terms_conditions')"
        >
          <button
            type="button"
            autofocus
            class="modal-close"
            :aria-label="$t('common.close')"
            @click="showTerms = false"
          >
            ✕
          </button>
          <h2 class="modal-title">{{ $t('auth.terms_conditions') }}</h2>
          <div class="terms-body">
            <p>{{ $t('auth.terms_body') }}</p>
          </div>
        </div>
      </div>
    </Teleport>

    <OtpModal
      v-model="otpModalOpen"
      :identifier="otpIdentifier"
      :channel="otpChannel"
      purpose="registration"
      :title="otpChannel === 'phone' ? $t('otp.title_phone') : $t('otp.title_email')"
      :dismissible="!isLoading"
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
const route = useRoute()
const { register, requestOtp, isLoading, error: authError } = useAuth()

useHead({ title: () => `${t('auth.register_title')} — ${t('app.name')}` })

const form = reactive({
  firstName: '',
  lastName: '',
  phone: '',
  email: '',
  password: '',
  confirmPassword: '',
  interests: [] as string[],
  agreeTerms: false,
})

const showTerms = ref(false)
const isSendingOtp = ref(false)
const otpModalOpen = ref(false)
const otpChannel = ref<'phone' | 'email'>('phone')
const otpIdentifier = ref('')
const localError = ref('')
const currentStep = ref<1 | 2>(1)
const showPassword = ref(false)

const backArrow = computed(() => (locale.value === 'ar' ? '→' : '←'))
const redirectValue = computed(() => {
  const value = route.query.redirect || route.query.returnTo
  const first = Array.isArray(value) ? value[0] : value
  return typeof first === 'string' && first.startsWith('/') && !first.startsWith('//') ? first : undefined
})
const loginTarget = computed(() => ({
  path: localePath('/auth/login'),
  query: redirectValue.value ? { redirect: redirectValue.value } : undefined,
}))

const accountTypes = [
  { value: 'student', icon: 'student', label: 'auth.type_student' },
  { value: 'tourist', icon: 'bed', label: 'auth.type_tourist' },
  { value: 'residential', icon: 'building', label: 'auth.type_residential' },
]

const passwordRules = computed(() => [
  { key: 'min_length', valid: form.password.length >= 8 },
  { key: 'uppercase', valid: /[A-Z]/.test(form.password) },
  { key: 'lowercase', valid: /[a-z]/.test(form.password) },
  { key: 'number', valid: /[0-9]/.test(form.password) },
  { key: 'symbol', valid: /[^A-Za-z0-9]/.test(form.password) },
])

const isPasswordValid = computed(() => passwordRules.value.every((r) => r.valid))
const canContinue = computed(
  () => form.firstName.trim() && form.lastName.trim() && /^[0-9]{9,10}$/.test(form.phone.replace(/^0/, '')),
)
const canSubmit = computed(
  () =>
    canContinue.value &&
    isPasswordValid.value &&
    form.password === form.confirmPassword &&
    (!form.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) &&
    form.agreeTerms,
)

const submitLabel = computed(() => {
  if (isSendingOtp.value) return t('otp.resending')
  if (isLoading.value) return t('common.loading')
  return t('auth.register_btn')
})

function fullPhone() {
  return `+962${form.phone.replace(/^0/, '')}`
}

const handleRegister = async () => {
  if (currentStep.value === 1) {
    if (canContinue.value) currentStep.value = 2
    return
  }
  if (!canSubmit.value) return
  localError.value = ''
  await sendOtpAndOpen('phone', fullPhone())
}

async function sendOtpAndOpen(channel: 'phone' | 'email', identifier: string) {
  isSendingOtp.value = true
  const result = await requestOtp(identifier, channel, 'registration')
  isSendingOtp.value = false
  if (!result.success) {
    localError.value = result.error || t('otp.send_failed')
    return
  }
  otpChannel.value = channel
  otpIdentifier.value = identifier
  otpModalOpen.value = true
}

async function onOtpVerified() {
  otpModalOpen.value = false
  await finalizeRegistration()
}

function onOtpCancelled() {
  otpModalOpen.value = false
}

async function finalizeRegistration() {
  await register({
    firstName: form.firstName,
    lastName: form.lastName,
    phone: form.phone,
    email: form.email || undefined,
    password: form.password,
    role: 'tenant',
    interests: form.interests,
  })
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
  padding: clamp(1.25rem, 4vw, 2.25rem);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-lg);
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
  margin-bottom: var(--space-lg);
}
.auth-logo-icon {
  font-size: 2.5rem;
}
.auth-logo-text {
  font-size: var(--fs-2xl);
  font-weight: 800;
  color: var(--color-primary);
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
.form-step {
  display: grid;
}

.registration-steps {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-xs);
  padding: 0;
  margin: 0 0 var(--space-xl);
  list-style: none;
}
.registration-steps li {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  color: var(--color-text-tertiary);
  font-size: var(--fs-xs);
  font-weight: 700;
}
.registration-steps li::after {
  content: '';
  height: 2px;
  flex: 1;
  background: var(--color-border);
}
.registration-steps li:last-child::after {
  display: none;
}
.registration-steps span {
  width: 24px;
  height: 24px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  border: 1px solid var(--color-border);
  background: var(--color-bg);
}
.registration-steps .active,
.registration-steps .done {
  color: var(--color-primary);
}
.registration-steps .active span,
.registration-steps .done span {
  color: #fff;
  border-color: var(--color-primary);
  background: var(--color-primary);
}
.registration-steps .done::after {
  background: var(--color-primary);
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
  transition: color var(--transition-fast);
}
.password-rule.valid {
  color: var(--color-success);
}
.rule-icon {
  font-size: 10px;
  width: 14px;
  text-align: center;
}

.password-wrapper {
  position: relative;
}
.password-wrapper .form-input {
  padding-inline-end: 3rem;
}
.password-toggle {
  position: absolute;
  inset-inline-end: 0.55rem;
  top: 50%;
  translate: 0 -50%;
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  padding: 7px;
  border: 0;
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  background: transparent;
}
.password-toggle:hover {
  color: var(--color-primary);
  background: var(--color-bg);
}
.password-toggle svg {
  width: 100%;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
}
.field-hint {
  margin: var(--space-xs) 0 0;
  color: var(--color-text-tertiary);
  font-size: var(--fs-xs);
}
.interests-fieldset {
  border: 0;
  padding: 0;
  min-width: 0;
}
.account-types {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-sm);
}
.account-type-option {
  cursor: pointer;
}
.account-type-option input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}
.account-type-option input:focus-visible + .account-type-label {
  outline: 3px solid color-mix(in srgb, var(--color-cta) 35%, transparent);
  outline-offset: 2px;
}
.account-type-label {
  display: grid;
  justify-items: center;
  gap: var(--space-xs);
  min-height: 82px;
  padding: 0.65rem;
  text-align: center;
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-md);
  transition: all var(--transition-fast);
  font-size: var(--fs-xs);
  font-weight: 600;
}
.account-type-option input:checked + .account-type-label {
  border-color: var(--color-cta);
  background: var(--color-cta-light);
  color: var(--color-cta);
}
.account-type-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.terms-link {
  padding: 0;
  border: 0;
  color: var(--color-cta);
  background: transparent;
  font: inherit;
  font-weight: 600;
  text-decoration: underline;
  cursor: pointer;
}
.registration-actions {
  display: flex;
  gap: var(--space-sm);
}
.registration-actions .btn-block {
  flex: 1;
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

.modal-title {
  font-size: var(--fs-xl);
  font-weight: 700;
  text-align: center;
  margin-bottom: var(--space-sm);
  color: var(--color-text-primary);
}
.terms-modal {
  max-height: 80vh;
  overflow-y: auto;
}
.terms-body {
  margin-top: var(--space-lg);
  color: var(--color-text-secondary);
  line-height: 1.8;
  font-size: var(--fs-sm);
}
.terms-body p {
  margin-bottom: var(--space-md);
}

@media (max-width: 560px) {
  .auth-page {
    padding: 0;
    background: var(--color-surface);
  }
  .auth-container {
    max-width: none;
    min-height: 100vh;
    border: 0;
    border-radius: 0;
    box-shadow: none;
  }
  .form-row {
    grid-template-columns: 1fr;
    gap: 0;
  }
  .account-types {
    grid-template-columns: 1fr;
  }
  .account-type-label {
    display: flex;
    justify-items: initial;
    min-height: auto;
    text-align: start;
  }
}
</style>
