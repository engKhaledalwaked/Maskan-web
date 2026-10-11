<template>
  <nav class="navbar" id="main-navbar" :aria-label="$t('nav.tenant_navigation')">
    <div class="navbar-brand">
      <NuxtLink :to="localePath('/')" class="navbar-logo" id="logo-link">
        <BrandLogo size="38px" />
        <span>{{ $t('app.name') }}</span>
      </NuxtLink>
    </div>

    <ul class="navbar-links" id="nav-links">
      <li>
        <NuxtLink :to="localePath('/home')" class="navbar-link" active-class="active" id="nav-home">
          {{ $t('nav.home') }}
        </NuxtLink>
      </li>
      <li>
        <NuxtLink :to="localePath('/explore')" class="navbar-link" active-class="active">
          {{ $t('nav.browse') }}
        </NuxtLink>
      </li>
      <li>
        <NuxtLink :to="localePath('/favorites')" class="navbar-link" active-class="active" id="nav-favorites">
          {{ $t('nav.favorites') }}
        </NuxtLink>
      </li>
      <li>
        <NuxtLink :to="localePath('/bookings')" class="navbar-link" active-class="active" id="nav-bookings">
          {{ $t('booking.my_bookings') }}
        </NuxtLink>
      </li>
      <li>
        <NuxtLink :to="localePath('/account')" class="navbar-link" active-class="active" id="nav-account">
          {{ $t('nav.account') }}
        </NuxtLink>
      </li>
    </ul>

    <div class="navbar-actions">
      <!-- Language Toggle -->
      <button
        type="button"
        class="btn-ghost navbar-action-btn"
        @click="toggleLocale"
        :title="otherLocaleName"
        :aria-label="otherLocaleName"
        id="lang-toggle"
      >
        {{ locale === 'ar' ? 'EN' : 'ع' }}
      </button>

      <!-- Theme Toggle -->
      <button
        type="button"
        class="btn-ghost navbar-action-btn"
        @click="toggleTheme"
        :aria-label="$t('common.toggle_theme')"
        id="theme-toggle"
      >
        <ThemeModeIcon size="30px" />
      </button>

      <!-- Notifications -->
      <NotificationBell v-if="isAuthenticated" />

      <!-- Auth Button -->
      <NuxtLink
        v-if="!isAuthenticated"
        :to="localePath('/auth/login')"
        class="btn btn-primary btn-nav"
        id="nav-login-btn"
      >
        {{ $t('nav.login') }}
      </NuxtLink>
    </div>
  </nav>
</template>

<script setup lang="ts">
const { locale, setLocale, t } = useI18n()
const localePath = useLocalePath()
const { toggleTheme } = useTheme()
const { isAuthenticated } = useAuth()

const otherLocaleName = computed(() =>
  locale.value === 'ar' ? t('common.language_english') : t('common.language_arabic'),
)

const toggleLocale = () => {
  const newLocale = locale.value === 'ar' ? 'en' : 'ar'
  void setLocale(newLocale)
}
</script>

<style scoped>
.navbar-action-btn {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1rem;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.9);
  background: rgba(255, 255, 255, 0.1);
  border: none;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.navbar-action-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: translateY(-1px);
}

[data-theme='dark'] .navbar-action-btn {
  color: var(--color-text-secondary);
  background: rgba(255, 255, 255, 0.05);
}

[data-theme='dark'] .navbar-action-btn:hover {
  background: rgba(255, 255, 255, 0.1);
}

.btn-nav {
  padding: 0.5rem 1.25rem;
  font-size: var(--fs-sm);
}

@media (max-width: 768px) {
  .btn-nav {
    display: none;
  }

  .navbar-action-btn {
    background: rgba(255, 255, 255, 0.08);
  }
}

@media (max-width: 480px) {
  .navbar-action-btn {
    width: 38px;
    height: 38px;
  }
}

@media (max-width: 360px) {
  .navbar-action-btn {
    width: 36px;
    height: 36px;
  }
}
</style>
