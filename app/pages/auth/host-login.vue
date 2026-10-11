<template>
  <div class="auth-page">
    <div class="auth-container container-sm">
      <NuxtLink :to="localePath('/')" class="auth-back" id="host-login-back"
        >{{ backArrow }} {{ $t('common.back') }}</NuxtLink
      >

      <div class="auth-logo">
        <span class="auth-logo-icon">
          <BrandLogo size="56px" />
        </span>
        <span class="auth-logo-text">{{ $t('app.name') }}</span>
      </div>

      <div class="host-badge">{{ $t('auth.host_badge') }}</div>

      <h1 class="auth-title" id="host-login-title">{{ $t('auth.login_title') }}</h1>

      <div class="toggle-group" id="host-login-method-toggle">
        <button
          type="button"
          class="toggle-btn"
          :class="{ active: loginMethod === 'phone' }"
          @click="loginMethod = 'phone'"
          id="host-toggle-phone"
        >
          {{ $t('auth.login_with_phone') }}
        </button>
        <button
          type="button"
          class="toggle-btn"
          :class="{ active: loginMethod === 'email' }"
          @click="loginMethod = 'email'"
          id="host-toggle-email"
        >
          {{ $t('auth.login_with_email') }}
        </button>
      </div>

      <form @submit.prevent="handleLogin" class="auth-form" id="host-login-form">
        <div v-if="loginMethod === 'phone'" class="form-group">
          <label class="form-label" for="host-phone">{{ $t('auth.phone') }}</label>
          <div class="phone-input-wrapper">
            <span class="phone-prefix">🇯🇴 +962</span>
            <input
              id="host-phone"
              v-model="phone"
              type="tel"
              class="form-input phone-input"
              placeholder="7XXXXXXXX"
              dir="ltr"
              maxlength="9"
            />
          </div>
        </div>

        <div v-if="loginMethod === 'email'" class="form-group">
          <label class="form-label" for="host-email">{{ $t('auth.email') }}</label>
          <input
            id="host-email"
            v-model="email"
            type="email"
            class="form-input"
            :placeholder="$t('auth.email_placeholder')"
            dir="ltr"
          />
        </div>

        <div class="form-group">
          <label class="form-label" for="host-password">{{ $t('auth.password') }}</label>
          <div class="password-wrapper">
            <input
              id="host-password"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              class="form-input"
            />
            <button type="button" class="password-toggle" @click="showPassword = !showPassword">
              {{ showPassword ? '🙈' : '👁️' }}
            </button>
          </div>
        </div>

        <p class="auth-forgot">{{ $t('auth.forgot_password_unavailable') }}</p>

        <div v-if="authError" class="auth-error">{{ authError }}</div>

        <button type="submit" class="btn btn-primary btn-block btn-lg" id="host-login-submit" :disabled="loading">
          {{ loading ? $t('common.loading') : $t('auth.login_btn') }}
        </button>

        <p class="auth-switch">
          {{ $t('auth.no_account') }}
          <NuxtLink :to="localePath('/auth/host-register')" id="go-host-register">{{
            $t('auth.create_account')
          }}</NuxtLink>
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
const { login, isLoading: loading, error: authError } = useAuth()

useHead({ title: () => `${t('auth.login_title')} — ${t('auth.host_register_title')}` })

const loginMethod = ref<'phone' | 'email'>('phone')
const phone = ref('')
const email = ref('')
const password = ref('')
const showPassword = ref(false)
const backArrow = computed(() => (locale.value === 'ar' ? '→' : '←'))

const handleLogin = async () => {
  await login(
    {
      email: loginMethod.value === 'email' ? email.value : undefined,
      phone: loginMethod.value === 'phone' ? phone.value : undefined,
      password: password.value,
    },
    {
      endpoint: '/api/auth/host-login',
    },
  )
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
}
.auth-back {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  margin-bottom: var(--space-xl);
}
.auth-back:hover {
  color: var(--color-primary);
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
  display: inline-block;
  margin: 0 auto var(--space-lg);
  width: fit-content;
  display: block;
  margin-left: auto;
  margin-right: auto;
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
  font-size: 1.2rem;
  cursor: pointer;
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
</style>
