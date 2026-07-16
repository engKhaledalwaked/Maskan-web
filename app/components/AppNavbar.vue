<template>
  <nav class="navbar" id="main-navbar">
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
        <NuxtLink :to="`${localePath('/home')}#categories`" class="navbar-link">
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

      <!-- Mobile Menu Button -->
      <button
        class="mobile-menu-btn"
        @click="mobileMenuOpen = !mobileMenuOpen"
        :aria-expanded="mobileMenuOpen"
        aria-controls="mobile-menu"
        :aria-label="$t('common.open_menu')"
        id="mobile-menu-toggle"
      >
        <span :class="{ open: mobileMenuOpen }">☰</span>
      </button>
    </div>

    <!-- Mobile Menu -->
    <Transition name="slide-down">
      <div v-if="mobileMenuOpen" class="mobile-menu" id="mobile-menu">
        <NuxtLink :to="localePath('/home')" class="mobile-menu-link" @click="mobileMenuOpen = false">
          <MaskanIcon name="home" mode="dark" size="28px" />
          {{ $t('nav.home') }}
        </NuxtLink>
        <NuxtLink :to="`${localePath('/home')}#categories`" class="mobile-menu-link" @click="mobileMenuOpen = false">
          <MaskanIcon name="search" mode="dark" size="28px" />
          {{ $t('nav.browse') }}
        </NuxtLink>
        <NuxtLink :to="localePath('/favorites')" class="mobile-menu-link" @click="mobileMenuOpen = false">
          <MaskanIcon name="heart" mode="dark" size="28px" />
          {{ $t('nav.favorites') }}
        </NuxtLink>
        <NuxtLink :to="localePath('/bookings')" class="mobile-menu-link" @click="mobileMenuOpen = false">
          <MaskanIcon name="calendar" mode="dark" size="28px" />
          {{ $t('booking.my_bookings') }}
        </NuxtLink>
        <NuxtLink :to="localePath('/account')" class="mobile-menu-link" @click="mobileMenuOpen = false">
          <MaskanIcon name="account" mode="dark" size="28px" />
          {{ $t('nav.account') }}
        </NuxtLink>
      </div>
    </Transition>
  </nav>
</template>

<script setup lang="ts">
const { locale, setLocale, t } = useI18n()
const localePath = useLocalePath()
const { toggleTheme } = useTheme()
const { isAuthenticated } = useAuth()
const mobileMenuOpen = ref(false)
const route = useRoute()

const otherLocaleName = computed(() =>
  locale.value === 'ar' ? t('common.language_english') : t('common.language_arabic')
)

const toggleLocale = () => {
  const newLocale = locale.value === 'ar' ? 'en' : 'ar'
  setLocale(newLocale)
  if (import.meta.client) {
    document.documentElement.setAttribute('dir', newLocale === 'ar' ? 'rtl' : 'ltr')
    document.documentElement.setAttribute('lang', newLocale)
  }
}

watch(() => route.fullPath, () => {
  mobileMenuOpen.value = false
})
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
  color: rgba(255,255,255,0.9);
  background: rgba(255,255,255,0.1);
  border: none;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.navbar-action-btn:hover {
  background: rgba(255,255,255,0.2);
  transform: scale(1.1);
}

[data-theme="dark"] .navbar-action-btn {
  color: var(--color-text-secondary);
  background: rgba(255,255,255,0.05);
}

[data-theme="dark"] .navbar-action-btn:hover {
  background: rgba(255,255,255,0.1);
}

.btn-nav {
  padding: 0.5rem 1.25rem;
  font-size: var(--fs-sm);
}

.mobile-menu-btn {
  display: none;
  width: 40px;
  height: 40px;
  background: transparent;
  border: none;
  color: #fff;
  font-size: 1.5rem;
  cursor: pointer;
}

[data-theme="dark"] .mobile-menu-btn {
  color: var(--color-text-primary);
}

.mobile-menu {
  position: absolute;
  top: var(--navbar-height);
  left: 0;
  right: 0;
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
  box-shadow: var(--shadow-lg);
  padding: var(--space-md);
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.mobile-menu-link {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: 0.75rem var(--space-md);
  border-radius: var(--radius-sm);
  color: var(--color-text-primary);
  font-weight: 500;
  transition: background var(--transition-fast);
}

.mobile-menu-link:hover {
  background: var(--color-surface-hover);
}

.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.3s ease;
}
.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

@media (max-width: 768px) {
  .mobile-menu-btn {
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .btn-nav {
    display: none;
  }
}

@media (max-width: 480px) {
  .navbar-action-btn,
  .mobile-menu-btn {
    width: 38px;
    height: 38px;
  }
}
</style>
