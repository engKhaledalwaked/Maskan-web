<template>
  <div class="auth-page">
    <div class="auth-container container-sm" aria-labelledby="login-title">
      <!-- Back -->
      <NuxtLink :to="localePath('/')" class="auth-back" id="login-back">
        {{ backArrow }} {{ $t('common.back') }}
      </NuxtLink>

      <!-- Logo -->
      <div class="auth-logo">
        <span class="auth-logo-icon">
          <BrandLogo size="56px" />
        </span>
        <span class="auth-logo-text">{{ $t('app.name') }}</span>
      </div>

      <h1 class="auth-title" id="login-title">{{ $t('auth.login_title') }}</h1>

      <!-- Phone / Email Toggle -->
      <div class="toggle-group" id="login-method-toggle">
        <button
          type="button"
          class="toggle-btn"
          :class="{ active: loginMethod === 'phone' }"
          @click="loginMethod = 'phone'"
          id="toggle-phone"
          :aria-pressed="loginMethod === 'phone'"
        >
          {{ $t('auth.login_with_phone') }}
        </button>
        <button
          type="button"
          class="toggle-btn"
          :class="{ active: loginMethod === 'email' }"
          @click="loginMethod = 'email'"
          id="toggle-email"
          :aria-pressed="loginMethod === 'email'"
        >
          {{ $t('auth.login_with_email') }}
        </button>
      </div>

      <!-- Login Form -->
      <form @submit.prevent="handleLogin" class="auth-form" id="login-form">
        <!-- Phone Input -->
        <div v-if="loginMethod === 'phone'" class="form-group">
          <label class="form-label" for="phone-input">{{ $t('auth.phone') }}</label>
          <div class="phone-input-wrapper">
            <span class="phone-prefix">🇯🇴 +962</span>
            <input
              id="phone-input"
              v-model="phone"
              type="tel"
              class="form-input phone-input"
              placeholder="7XXXXXXXX"
              dir="ltr"
              maxlength="9"
              autocomplete="tel"
              inputmode="numeric"
            />
          </div>
          <p v-if="errors.phone" class="form-error">{{ errors.phone }}</p>
        </div>

        <!-- Email Input -->
        <div v-if="loginMethod === 'email'" class="form-group">
          <label class="form-label" for="email-input">{{ $t('auth.email') }}</label>
          <input
            id="email-input"
            v-model="email"
            type="email"
            class="form-input"
            :placeholder="$t('auth.email_placeholder')"
            dir="ltr"
            autocomplete="email"
          />
          <p v-if="errors.email" class="form-error">{{ errors.email }}</p>
        </div>

        <!-- Password -->
        <div class="form-group">
          <label class="form-label" for="password-input">{{ $t('auth.password') }}</label>
          <div class="password-wrapper">
            <input
              id="password-input"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              class="form-input"
              :placeholder="$t('auth.password')"
              autocomplete="current-password"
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
          <p v-if="errors.password" class="form-error">{{ errors.password }}</p>
        </div>

        <!-- Forgot Password -->
        <NuxtLink :to="forgotPasswordTarget" class="auth-forgot" id="forgot-password">
          {{ $t('auth.forgot_password') }}
        </NuxtLink>

        <!-- Error Message -->
        <div v-if="authError || errors.general" class="auth-error" role="alert">
          {{ authError || errors.general }}
        </div>

        <!-- Login Button -->
        <button type="submit" class="btn btn-primary btn-block btn-lg" id="login-submit" :disabled="isLoading">
          <span v-if="isLoading" class="btn-spinner"></span>
          {{ isLoading ? $t('common.loading') : $t('auth.login_btn') }}
        </button>

        <!-- Create Account -->
        <p class="auth-switch">
          {{ $t('auth.no_account') }}
          <NuxtLink :to="registerTarget" id="go-register">{{ $t('auth.create_account') }}</NuxtLink>
        </p>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  layout: false,
  pageTransition: false,
  layoutTransition: false,
  middleware: 'guest',
})

const { t, locale } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const { login, isLoading, error: authError } = useAuth()
const { validators } = useValidators()

useHead({ title: () => `${t('auth.login_title')} — ${t('app.name')}` })

const loginMethod = ref<'phone' | 'email'>('phone')
const phone = ref('')
const email = ref('')
const password = ref('')
const showPassword = ref(false)
const errors = ref<Record<string, string>>({})
const backArrow = computed(() => (locale.value === 'ar' ? '→' : '←'))
const redirectValue = computed(() => {
  const value = route.query.redirect || route.query.returnTo
  const first = Array.isArray(value) ? value[0] : value
  return typeof first === 'string' && first.startsWith('/') && !first.startsWith('//') ? first : undefined
})
const redirectQuery = computed(() => (redirectValue.value ? { redirect: redirectValue.value } : undefined))
const forgotPasswordTarget = computed(() => ({ path: localePath('/auth/forgot-password'), query: redirectQuery.value }))
const registerTarget = computed(() => ({ path: localePath('/auth/register'), query: redirectQuery.value }))

const handleLogin = async () => {
  errors.value = {}

  if (loginMethod.value === 'email') {
    const emailError = validators.email(email.value)
    const passwordError = validators.password(password.value)
    if (emailError || passwordError) {
      if (emailError) errors.value.email = emailError
      if (passwordError) errors.value.password = passwordError
      return
    }
  } else {
    const phoneError = validators.phone(phone.value)
    const passwordError = validators.password(password.value)
    if (phoneError || passwordError) {
      if (phoneError) errors.value.phone = phoneError
      if (passwordError) errors.value.password = passwordError
      return
    }
  }

  const result = await login({
    email: loginMethod.value === 'email' ? email.value : undefined,
    phone: loginMethod.value === 'phone' ? phone.value : undefined,
    password: password.value,
  })

  if (!result.success) {
    errors.value.general = result.error || ''
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  background: var(--color-bg);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-xl) var(--space-lg);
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
  margin-bottom: var(--space-xl);
  transition: color var(--transition-fast);
}

.auth-back:hover {
  color: var(--color-primary);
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

.toggle-group {
  margin-bottom: var(--space-xl);
}

.auth-form {
  display: flex;
  flex-direction: column;
}

.phone-input-wrapper {
  display: flex;
  align-items: center;
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow: hidden;
  background: var(--color-surface);
  transition: all var(--transition-fast);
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

.password-wrapper {
  position: relative;
}

.password-toggle {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  cursor: pointer;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  padding: 7px;
  color: var(--color-text-secondary);
  border-radius: var(--radius-sm);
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

[dir='ltr'] .password-toggle {
  left: auto;
  right: 12px;
}

.auth-forgot {
  display: block;
  text-align: center;
  font-size: var(--fs-sm);
  color: var(--color-text-secondary);
  margin-bottom: var(--space-lg);
}

.auth-forgot:hover {
  color: var(--color-cta);
}

.auth-error {
  background: var(--color-error);
  color: #fff;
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

.btn-spinner {
  display: inline-block;
  width: 18px;
  height: 18px;
  border: 2.5px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
  margin-inline-end: var(--space-sm);
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 520px) {
  .auth-page {
    padding: 0;
    background: var(--color-surface);
    align-items: stretch;
  }
  .auth-container {
    max-width: none;
    min-height: 100vh;
    border: 0;
    border-radius: 0;
    box-shadow: none;
    padding-top: var(--space-lg);
  }
}
</style>
