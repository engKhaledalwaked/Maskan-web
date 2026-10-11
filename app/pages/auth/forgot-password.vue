<template>
  <main class="recovery-page">
    <section class="recovery-card" aria-labelledby="recovery-title">
      <NuxtLink :to="loginTarget" class="recovery-back"> {{ backArrow }} {{ $t('common.back') }} </NuxtLink>

      <div class="recovery-brand">
        <BrandLogo size="52px" />
        <span>{{ $t('app.name') }}</span>
      </div>

      <template v-if="stage !== 'success'">
        <p class="recovery-step">{{ $t('auth.recovery_step', { current: stage === 'identify' ? 1 : 2, total: 2 }) }}</p>
        <h1 id="recovery-title">{{ $t('auth.forgot_password') }}</h1>
        <p class="recovery-intro">
          {{ stage === 'identify' ? $t('auth.recovery_intro') : $t('auth.recovery_password_intro') }}
        </p>
      </template>

      <form v-if="stage === 'identify'" class="recovery-form" @submit.prevent="sendRecoveryCode">
        <div class="toggle-group" role="group" :aria-label="$t('auth.recovery_method')">
          <button
            type="button"
            class="toggle-btn"
            :class="{ active: method === 'phone' }"
            :aria-pressed="method === 'phone'"
            @click="selectMethod('phone')"
          >
            {{ $t('auth.login_with_phone') }}
          </button>
          <button
            type="button"
            class="toggle-btn"
            :class="{ active: method === 'email' }"
            :aria-pressed="method === 'email'"
            @click="selectMethod('email')"
          >
            {{ $t('auth.login_with_email') }}
          </button>
        </div>

        <div v-if="method === 'phone'" class="form-group">
          <label class="form-label" for="recovery-phone">{{ $t('auth.phone') }}</label>
          <div class="phone-field">
            <bdi class="phone-prefix">+962</bdi>
            <input
              id="recovery-phone"
              v-model="phone"
              class="form-input"
              type="tel"
              inputmode="numeric"
              autocomplete="tel"
              maxlength="10"
              placeholder="7XXXXXXXX"
              dir="ltr"
            />
          </div>
        </div>

        <div v-else class="form-group">
          <label class="form-label" for="recovery-email">{{ $t('auth.email') }}</label>
          <input
            id="recovery-email"
            v-model.trim="email"
            class="form-input"
            type="email"
            autocomplete="email"
            dir="ltr"
            :placeholder="$t('auth.email_placeholder')"
          />
        </div>

        <p v-if="localError" class="recovery-error" role="alert">{{ localError }}</p>

        <button class="btn btn-primary btn-lg btn-block" type="submit" :disabled="sending">
          <span v-if="sending" class="btn-spinner" aria-hidden="true" />
          {{ sending ? $t('common.loading') : $t('auth.send_recovery_code') }}
        </button>
      </form>

      <form v-else-if="stage === 'reset'" class="recovery-form" @submit.prevent="submitNewPassword">
        <div class="form-group">
          <label class="form-label" for="recovery-password">{{ $t('auth.new_password') }}</label>
          <div class="password-field">
            <input
              id="recovery-password"
              v-model="newPassword"
              class="form-input"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="new-password"
            />
            <button
              type="button"
              class="visibility-button"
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
        </div>

        <div class="form-group">
          <label class="form-label" for="recovery-confirm">{{ $t('auth.confirm_password') }}</label>
          <input
            id="recovery-confirm"
            v-model="confirmPassword"
            class="form-input"
            type="password"
            autocomplete="new-password"
          />
        </div>

        <ul class="password-checks" :aria-label="$t('auth.password_requirements')">
          <li :class="{ valid: newPassword.length >= 8 }">{{ $t('password_rules.min_length') }}</li>
          <li :class="{ valid: hasMixedCase }">{{ $t('auth.mixed_case') }}</li>
          <li :class="{ valid: hasNumberAndSymbol }">{{ $t('auth.number_and_symbol') }}</li>
        </ul>

        <p v-if="localError" class="recovery-error" role="alert">{{ localError }}</p>

        <button class="btn btn-primary btn-lg btn-block" type="submit" :disabled="!passwordValid || isLoading">
          {{ isLoading ? $t('common.loading') : $t('auth.set_new_password') }}
        </button>
      </form>

      <div v-else class="recovery-success" role="status">
        <span class="success-icon"><MaskanIcon name="check" size="34px" /></span>
        <h1 id="recovery-title">{{ $t('auth.recovery_success_title') }}</h1>
        <p>{{ $t('auth.recovery_success_desc') }}</p>
        <NuxtLink :to="loginTarget" class="btn btn-primary btn-lg btn-block">{{ $t('auth.login_btn') }}</NuxtLink>
      </div>
    </section>

    <OtpModal
      v-model="otpOpen"
      :identifier="identifier"
      :channel="method"
      purpose="password_reset"
      :title="$t('auth.recovery_code_title')"
      :dismissible="!sending"
      @verified="onOtpVerified"
    />
  </main>
</template>

<script setup lang="ts">
definePageMeta({ layout: false, middleware: 'guest' })

const { t, locale } = useI18n()
const route = useRoute()
const localePath = useLocalePath()
const { requestOtp, resetPasswordWithOtp, isLoading } = useAuth()
const { validators } = useValidators()

useHead({ title: () => `${t('auth.forgot_password')} — ${t('app.name')}` })

const method = ref<'phone' | 'email'>('phone')
const phone = ref('')
const email = ref('')
const stage = ref<'identify' | 'reset' | 'success'>('identify')
const otpOpen = ref(false)
const sending = ref(false)
const verifiedCode = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const showPassword = ref(false)
const localError = ref('')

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
const identifier = computed(() =>
  method.value === 'phone' ? normalizePhone(phone.value) : email.value.trim().toLowerCase(),
)
const hasMixedCase = computed(() => /[a-z]/.test(newPassword.value) && /[A-Z]/.test(newPassword.value))
const hasNumberAndSymbol = computed(() => /\d/.test(newPassword.value) && /[^A-Za-z0-9]/.test(newPassword.value))
const passwordValid = computed(
  () =>
    newPassword.value.length >= 8 &&
    hasMixedCase.value &&
    hasNumberAndSymbol.value &&
    newPassword.value === confirmPassword.value,
)

async function sendRecoveryCode() {
  localError.value = ''
  const validationError =
    method.value === 'phone' ? validators.phone(phone.value.replace(/^0/, '')) : validators.email(email.value)
  if (validationError) {
    localError.value = validationError
    return
  }

  sending.value = true
  const result = await requestOtp(identifier.value, method.value, 'password_reset')
  sending.value = false
  if (!result.success) {
    localError.value = result.error || t('otp.send_failed')
    return
  }
  otpOpen.value = true
}

function onOtpVerified(payload: { code: string }) {
  verifiedCode.value = payload.code
  otpOpen.value = false
  stage.value = 'reset'
  localError.value = ''
}

async function submitNewPassword() {
  if (!passwordValid.value) return
  localError.value = ''
  const result = await resetPasswordWithOtp({
    identifier: identifier.value,
    channel: method.value,
    newPassword: newPassword.value,
    code: verifiedCode.value,
  })
  if (!result.success) {
    localError.value = result.error || t('auth.recovery_failed')
    return
  }
  stage.value = 'success'
}

function normalizePhone(value: string) {
  const digits = value.replace(/[^\d]/g, '')
  if (digits.startsWith('962')) return `+${digits}`
  return `+962${digits.replace(/^0/, '')}`
}

function selectMethod(nextMethod: 'phone' | 'email') {
  if (method.value === nextMethod) return
  method.value = nextMethod
  localError.value = ''
}
</script>

<style scoped>
.recovery-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: var(--space-xl) var(--space-md);
  background:
    radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--color-primary) 10%, transparent), transparent 44%),
    var(--color-bg);
}
.recovery-card {
  width: min(100%, 520px);
  padding: clamp(1.25rem, 4vw, 2.25rem);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-lg);
}
.recovery-back {
  display: inline-flex;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  margin-bottom: var(--space-lg);
}
.recovery-brand {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-xs);
  color: var(--color-primary);
  font-size: var(--fs-xl);
  font-weight: 900;
  margin-bottom: var(--space-lg);
}
.recovery-step {
  color: var(--color-cta);
  font-size: var(--fs-xs);
  font-weight: 800;
  margin: 0 0 0.35rem;
  text-align: center;
}
h1 {
  color: var(--color-text-primary);
  font-size: var(--fs-2xl);
  text-align: center;
  margin: 0;
}
.recovery-intro {
  color: var(--color-text-secondary);
  line-height: 1.7;
  text-align: center;
  margin: var(--space-xs) auto var(--space-xl);
  max-width: 42ch;
}
.recovery-form {
  display: grid;
  gap: var(--space-md);
}
.phone-field {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: stretch;
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow: hidden;
  background: var(--color-surface);
}
.phone-field:focus-within {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-primary) 14%, transparent);
}
.phone-prefix {
  display: grid;
  place-items: center;
  padding: 0 var(--space-md);
  border-inline-end: 1px solid var(--color-border);
  color: var(--color-text-secondary);
  background: var(--color-bg);
  font-weight: 700;
}
.phone-field .form-input {
  border: 0;
  box-shadow: none;
}
.password-field {
  position: relative;
}
.password-field .form-input {
  padding-inline-end: 3rem;
}
.visibility-button {
  position: absolute;
  inset-inline-end: 0.55rem;
  top: 50%;
  translate: 0 -50%;
  display: grid;
  place-items: center;
  width: 2.2rem;
  height: 2.2rem;
  border: 0;
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  background: transparent;
}
.visibility-button:hover {
  color: var(--color-primary);
  background: var(--color-bg);
}
.visibility-button svg {
  width: 1.25rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
}
.password-checks {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-xs);
  padding: 0;
  margin: -0.25rem 0 0;
  list-style: none;
  font-size: 0.72rem;
  color: var(--color-text-tertiary);
}
.password-checks li::before {
  content: '○';
  margin-inline-end: 0.25rem;
}
.password-checks li.valid {
  color: var(--color-success);
}
.password-checks li.valid::before {
  content: '✓';
}
.recovery-error {
  margin: 0;
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-md);
  color: var(--color-error);
  background: color-mix(in srgb, var(--color-error) 12%, transparent);
  font-size: var(--fs-sm);
}
.recovery-success {
  display: grid;
  gap: var(--space-md);
  text-align: center;
}
.recovery-success p {
  color: var(--color-text-secondary);
  margin: 0 0 var(--space-sm);
}
.success-icon {
  width: 68px;
  height: 68px;
  display: grid;
  place-items: center;
  justify-self: center;
  color: var(--color-success);
  border-radius: 50%;
  background: color-mix(in srgb, var(--color-success) 14%, transparent);
}
.btn-spinner {
  width: 18px;
  height: 18px;
  border: 2px solid currentColor;
  border-top-color: transparent;
  border-radius: 50%;
  animation: spin 0.65s linear infinite;
}
@keyframes spin {
  to {
    rotate: 1turn;
  }
}
@media (max-width: 520px) {
  .recovery-page {
    padding: 0;
    background: var(--color-surface);
  }
  .recovery-card {
    min-height: 100vh;
    border: 0;
    border-radius: 0;
    box-shadow: none;
  }
  .password-checks {
    grid-template-columns: 1fr;
  }
}
</style>
