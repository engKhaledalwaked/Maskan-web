<template>
  <div class="auth-layout">
    <div class="auth-container">
      <div class="auth-card">
        <div class="auth-logo">
          <NuxtLink :to="localePath('/')" class="auth-logo-link">
            <MaskanIcon name="home" size="34px" />
            <span>{{ $t('app.name') }}</span>
          </NuxtLink>
        </div>
        <slot />
      </div>
      <div class="auth-footer">
        <NuxtLink :to="localePath('/')">{{ $t('auth.back_to_home') }}</NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const localePath = useLocalePath()

definePageMeta({
  layout: 'auth',
  middleware: 'guest',
})
</script>

<style scoped>
.auth-layout {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-bg);
  padding: var(--space-lg);
}

.auth-container {
  width: 100%;
  max-width: 440px;
}

.auth-card {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: var(--space-2xl);
  box-shadow: var(--shadow-card);
}

.auth-logo {
  text-align: center;
  margin-bottom: var(--space-xl);
}

.auth-logo-link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
  font-size: var(--fs-xl);
  font-weight: 800;
  color: var(--color-primary);
  text-decoration: none;
}

.auth-footer {
  text-align: center;
  margin-top: var(--space-lg);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.auth-footer a {
  color: var(--color-primary);
  text-decoration: none;
}

.auth-footer a:hover {
  text-decoration: underline;
}
</style>
