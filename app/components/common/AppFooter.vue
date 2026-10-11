<template>
  <footer class="app-footer">
    <div class="container app-footer__inner">
      <div class="app-footer__brand">
        <NuxtLink :to="localePath('/')" class="app-footer__logo">
          <BrandLogo size="38px" />
          <span>{{ $t('app.name') }}</span>
        </NuxtLink>
        <p class="app-footer__tagline">{{ $t('app.tagline') }}</p>
      </div>

      <div class="app-footer__links">
        <div class="app-footer__column">
          <h4 class="app-footer__heading">{{ $t('nav.home') }}</h4>
          <ul class="app-footer__list">
            <li>
              <NuxtLink :to="localePath('/home')">{{ $t('nav.home') }}</NuxtLink>
            </li>
            <li>
              <NuxtLink :to="localePath('/favorites')">{{ $t('nav.favorites') }}</NuxtLink>
            </li>
            <li>
              <NuxtLink :to="localePath('/account')">{{ $t('nav.account') }}</NuxtLink>
            </li>
          </ul>
        </div>

        <div class="app-footer__column">
          <h4 class="app-footer__heading">{{ $t('welcome.feature_3_title') }}</h4>
          <ul class="app-footer__list">
            <li>
              <NuxtLink :to="localePath('/properties/tourist')">{{ $t('categories.tourist') }}</NuxtLink>
            </li>
            <li>
              <NuxtLink :to="localePath('/properties/student')">{{ $t('categories.student') }}</NuxtLink>
            </li>
            <li>
              <NuxtLink :to="localePath('/properties/residential')">{{ $t('categories.residential') }}</NuxtLink>
            </li>
          </ul>
        </div>

        <div class="app-footer__column">
          <h4 class="app-footer__heading">{{ $t('auth.host_badge') }}</h4>
          <ul class="app-footer__list">
            <li>
              <NuxtLink :to="localePath('/auth/host-login')">{{ $t('auth.login_btn') }}</NuxtLink>
            </li>
            <li>
              <NuxtLink :to="localePath('/auth/host-register')">{{ $t('auth.host_request_btn') }}</NuxtLink>
            </li>
          </ul>
        </div>
      </div>

      <div class="app-footer__bottom">
        <p class="app-footer__copyright">© {{ currentYear }} {{ $t('app.name') }}</p>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
const localePath = useLocalePath()
const currentYear = new Date().getFullYear()
</script>

<style scoped>
.app-footer {
  background: var(--color-primary);
  padding: var(--space-3xl) 0 var(--space-xl);
  margin-top: auto;
}

[data-theme='dark'] .app-footer {
  background: var(--color-surface-raised);
  border-top: 1px solid var(--color-border);
}

.app-footer__inner {
  display: grid;
  gap: var(--space-2xl);
}

.app-footer__brand {
  max-width: 280px;
}

.app-footer__logo {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
  font-size: var(--fs-xl);
  font-weight: 800;
  color: #fff;
  text-decoration: none;
}

[data-theme='dark'] .app-footer__logo {
  color: var(--color-primary);
}

[data-theme='dark'] .app-footer__tagline,
[data-theme='dark'] .app-footer__list a {
  color: var(--color-text-secondary);
}

[data-theme='dark'] .app-footer__heading {
  color: var(--color-text-primary);
}

.app-footer__tagline {
  color: rgba(255, 255, 255, 0.7);
  font-size: var(--fs-sm);
  margin-top: var(--space-sm);
}

.app-footer__links {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: var(--space-xl);
}

.app-footer__heading {
  font-size: var(--fs-sm);
  font-weight: 700;
  color: #fff;
  margin-bottom: var(--space-md);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.app-footer__list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.app-footer__list a {
  color: rgba(255, 255, 255, 0.7);
  font-size: var(--fs-sm);
  text-decoration: none;
  transition: color var(--transition-fast);
}

.app-footer__list a:hover {
  color: #fff;
}

[data-theme='dark'] .app-footer__list a:hover {
  color: var(--color-primary-light);
}

.app-footer__bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: var(--space-xl);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.app-footer__copyright {
  color: rgba(255, 255, 255, 0.6);
  font-size: var(--fs-sm);
}

[data-theme='dark'] .app-footer__copyright {
  color: var(--color-text-tertiary);
}

.app-footer__social {
  display: flex;
  gap: var(--space-md);
}

.app-footer__social-link {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: var(--fs-sm);
  transition: all var(--transition-fast);
}

.app-footer__social-link:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: scale(1.1);
}

@media (max-width: 768px) {
  .app-footer__bottom {
    flex-direction: column;
    gap: var(--space-md);
    text-align: center;
  }
}
</style>
