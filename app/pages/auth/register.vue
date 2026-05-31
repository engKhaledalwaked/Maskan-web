<template>
  <div class="auth-page">
    <div class="auth-container container-sm">
      <NuxtLink :to="localePath('/auth/login')" class="auth-back" id="register-back">{{ backArrow }} {{ $t('common.back') }}</NuxtLink>

      <div class="auth-logo">
        <span class="auth-logo-icon">
          <BrandLogo size="56px" />
        </span>
        <span class="auth-logo-text">{{ $t('app.name') }}</span>
      </div>

      <h1 class="auth-title" id="register-title">{{ $t('auth.register_title') }}</h1>

      <form @submit.prevent="handleRegister" class="auth-form" id="register-form">
        <!-- Names -->
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="first-name">{{ $t('auth.first_name') }}</label>
            <input id="first-name" v-model="form.firstName" type="text" class="form-input" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="last-name">{{ $t('auth.last_name') }}</label>
            <input id="last-name" v-model="form.lastName" type="text" class="form-input" required />
          </div>
        </div>

        <!-- Phone -->
        <div class="form-group">
          <label class="form-label" for="reg-phone">{{ $t('auth.phone') }}</label>
          <div class="phone-input-wrapper">
            <span class="phone-prefix">🇯🇴 +962</span>
            <input id="reg-phone" v-model="form.phone" type="tel" class="form-input phone-input" placeholder="7XXXXXXXX" dir="ltr" maxlength="9" required />
          </div>
        </div>

        <!-- Email (optional) -->
        <div class="form-group">
          <label class="form-label" for="reg-email">{{ $t('auth.email_optional') }}</label>
          <input id="reg-email" v-model="form.email" type="email" class="form-input" dir="ltr" />
        </div>

        <!-- Password -->
        <div class="form-group">
          <label class="form-label" for="reg-password">{{ $t('auth.password') }}</label>
          <input id="reg-password" v-model="form.password" type="password" class="form-input" required />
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
          <input id="reg-confirm" v-model="form.confirmPassword" type="password" class="form-input"
                 :class="{ 'form-input-error': form.confirmPassword && form.confirmPassword !== form.password }" required />
        </div>

        <!-- Account Type -->
        <div class="form-group">
          <label class="form-label">{{ $t('auth.account_type') }}</label>
          <div class="account-types">
            <label class="account-type-option" v-for="type in accountTypes" :key="type.value">
              <input type="checkbox" v-model="form.interests" :value="type.value" />
              <span class="account-type-label">
                <span class="account-type-icon">
                  <MaskanIcon :name="type.icon" size="26px" />
                </span>
                {{ $t(type.label) }}
              </span>
            </label>
          </div>
        </div>

        <!-- Terms -->
        <div class="form-group">
          <label class="checkbox-wrapper" id="terms-checkbox">
            <input type="checkbox" v-model="form.agreeTerms" required />
            <span>
              {{ $t('auth.agree_terms') }}
              <a href="#" @click.prevent="showTerms = true" class="terms-link">{{ $t('auth.terms_conditions') }}</a>
            </span>
          </label>
        </div>

        <div v-if="authError" class="auth-error">
          {{ authError }}
        </div>

        <!-- Submit -->
        <button type="submit" class="btn btn-primary btn-block btn-lg" id="register-submit"
                :disabled="!canSubmit || isLoading || isSendingOtp">
          {{ submitLabel }}
        </button>

        <p class="auth-switch">
          {{ $t('auth.have_account') }}
          <NuxtLink :to="localePath('/auth/login')">{{ $t('auth.login_btn') }}</NuxtLink>
        </p>
      </form>
    </div>

    <!-- Terms Modal -->
    <Teleport to="body">
      <div v-if="showTerms" class="modal-overlay" @click.self="showTerms = false">
        <div class="modal-content terms-modal">
          <button class="modal-close" @click="showTerms = false">✕</button>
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
const { register, requestOtp, isLoading, error: authError } = useAuth()

useHead({ title: () => `${t('auth.register_title')} — ${t('app.name')}` })

const form = reactive({
  firstName: '', lastName: '', phone: '', email: '',
  password: '', confirmPassword: '', interests: [] as string[], agreeTerms: false,
})

const showTerms = ref(false)
const isSendingOtp = ref(false)
const otpModalOpen = ref(false)
const otpChannel = ref<'phone' | 'email'>('phone')
const otpIdentifier = ref('')
const verifiedTargets = reactive<{ phone: boolean; email: boolean }>({ phone: false, email: false })
const localError = ref('')

const backArrow = computed(() => locale.value === 'ar' ? '→' : '←')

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

const isPasswordValid = computed(() => passwordRules.value.every(r => r.valid))
const canSubmit = computed(() =>
  form.firstName && form.lastName && form.phone.length >= 9 &&
  isPasswordValid.value && form.password === form.confirmPassword &&
  form.interests.length > 0 && form.agreeTerms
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
  if (!canSubmit.value) return
  localError.value = ''
  verifiedTargets.phone = false
  verifiedTargets.email = false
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
  if (otpChannel.value === 'phone') {
    verifiedTargets.phone = true
    if (form.email) {
      await sendOtpAndOpen('email', form.email)
      return
    }
  } else {
    verifiedTargets.email = true
  }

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
.auth-page { min-height: 100vh; background: var(--color-bg); padding: var(--space-xl) var(--space-lg); display: flex; justify-content: center; }
.auth-container { width: 100%; }
.auth-back { display: inline-flex; align-items: center; gap: var(--space-xs); color: var(--color-text-secondary); font-size: var(--fs-sm); margin-bottom: var(--space-lg); }
.auth-logo { display: flex; align-items: center; justify-content: center; gap: var(--space-sm); margin-bottom: var(--space-lg); }
.auth-logo-icon { font-size: 2.5rem; }
.auth-logo-text { font-size: var(--fs-2xl); font-weight: 800; color: var(--color-primary); }
.auth-title { text-align: center; font-size: var(--fs-xl); font-weight: 700; color: var(--color-text-primary); margin-bottom: var(--space-xl); }
.auth-form { display: flex; flex-direction: column; }

.form-row { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-md); }

.phone-input-wrapper { display: flex; align-items: center; border: 1.5px solid var(--color-border); border-radius: var(--radius-md); overflow: hidden; background: var(--color-surface); }
.phone-input-wrapper:focus-within { border-color: var(--color-primary); box-shadow: 0 0 0 3px rgba(11,43,86,0.1); }
.phone-prefix { padding: 0.85rem 0.75rem; background: var(--color-bg); border-inline-end: 1px solid var(--color-border); font-weight: 600; font-size: var(--fs-sm); color: var(--color-text-secondary); white-space: nowrap; }
.phone-input { border: none !important; box-shadow: none !important; }

.password-rules { display: flex; flex-wrap: wrap; gap: var(--space-xs) var(--space-md); margin-top: var(--space-sm); }
.password-rule { display: flex; align-items: center; gap: 4px; font-size: var(--fs-xs); color: var(--color-text-tertiary); transition: color var(--transition-fast); }
.password-rule.valid { color: var(--color-success); }
.rule-icon { font-size: 10px; width: 14px; text-align: center; }

.account-types { display: flex; flex-direction: column; gap: var(--space-sm); }
.account-type-option { cursor: pointer; }
.account-type-option input { display: none; }
.account-type-label { display: flex; align-items: center; gap: var(--space-sm); padding: 0.75rem var(--space-md); border: 1.5px solid var(--color-border); border-radius: var(--radius-md); transition: all var(--transition-fast); font-weight: 500; }
.account-type-option input:checked + .account-type-label { border-color: var(--color-cta); background: var(--color-cta-light); color: var(--color-cta); }
.account-type-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.terms-link { color: var(--color-cta); font-weight: 600; text-decoration: underline; }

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

.auth-switch { text-align: center; font-size: var(--fs-sm); color: var(--color-text-secondary); margin-top: var(--space-lg); }
.auth-switch a { color: var(--color-cta); font-weight: 600; }

.modal-title { font-size: var(--fs-xl); font-weight: 700; text-align: center; margin-bottom: var(--space-sm); color: var(--color-text-primary); }
.terms-modal { max-height: 80vh; overflow-y: auto; }
.terms-body { margin-top: var(--space-lg); color: var(--color-text-secondary); line-height: 1.8; font-size: var(--fs-sm); }
.terms-body p { margin-bottom: var(--space-md); }

@media (max-width: 560px) {
  .form-row {
    grid-template-columns: 1fr;
    gap: 0;
  }
}
</style>
