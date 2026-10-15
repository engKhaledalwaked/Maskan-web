<template>
  <div class="owner-layout">
    <header class="owner-topbar">
      <NuxtLink :to="localePath('/owner')" class="owner-logo">
        <BrandLogo size="36px" />
        <span>{{ $t('owner.layout.brand') }}</span>
      </NuxtLink>

      <nav class="owner-nav">
        <NuxtLink :to="localePath('/owner')" class="owner-nav-link" active-class="active">
          {{ $t('nav.home') }}
        </NuxtLink>
        <NuxtLink :to="localePath('/owner/listings')" class="owner-nav-link" active-class="active">
          {{ $t('owner.layout.listings') }}
        </NuxtLink>
        <NuxtLink :to="localePath('/owner/manage')" class="owner-nav-link" active-class="active">
          {{ $t('owner.layout.manage') }}
        </NuxtLink>
        <NuxtLink :to="localePath('/owner/bookings')" class="owner-nav-link" active-class="active">
          {{ $t('booking.incoming_bookings') }}
        </NuxtLink>
        <NuxtLink :to="localePath('/owner/subscription')" class="owner-nav-link" active-class="active">
          {{ $t('owner.layout.plans') }}
        </NuxtLink>
        <NuxtLink :to="localePath('/owner/billing')" class="owner-nav-link" active-class="active">
          {{ $t('billing.title') }}
        </NuxtLink>
        <NuxtLink :to="localePath('/owner/account')" class="owner-nav-link" active-class="active">
          {{ $t('nav.account') }}
        </NuxtLink>
      </nav>

      <div class="owner-actions">
        <NotificationBell />
        <NuxtLink :to="localePath('/owner/properties/new')" class="btn btn-primary owner-add-btn">
          <MaskanIcon name="addHome" mode="light" size="20px" />
          {{ $t('owner.layout.add_property') }}
        </NuxtLink>
        <button
          class="owner-icon-btn owner-lang-btn"
          type="button"
          @click="toggleLocale"
          :aria-label="$t('owner.layout.switch_language')"
        >
          {{ locale === 'ar' ? 'EN' : 'ع' }}
        </button>
        <button class="owner-icon-btn" type="button" @click="toggleTheme" :aria-label="$t('owner.layout.toggle_theme')">
          <ThemeModeIcon size="28px" />
        </button>
      </div>
    </header>

    <main class="owner-main">
      <ShowcaseBanner />
      <slot />
    </main>

    <nav class="owner-bottom-nav" :aria-label="$t('owner.layout.owner_navigation')">
      <NuxtLink :to="localePath('/owner')" class="owner-bottom-link" active-class="active">
        <MaskanIcon name="home" size="24px" />
        <span>{{ $t('nav.home') }}</span>
      </NuxtLink>
      <NuxtLink :to="localePath('/owner/listings')" class="owner-bottom-link" active-class="active">
        <MaskanIcon name="building" size="24px" />
        <span>{{ $t('owner.layout.listings_short') }}</span>
      </NuxtLink>
      <NuxtLink :to="localePath('/owner/manage')" class="owner-bottom-link" active-class="active">
        <MaskanIcon name="stats" size="24px" />
        <span>{{ $t('owner.layout.manage_short') }}</span>
      </NuxtLink>
      <NuxtLink :to="localePath('/owner/account')" class="owner-bottom-link" active-class="active">
        <MaskanIcon name="account" size="24px" />
        <span>{{ $t('nav.account') }}</span>
      </NuxtLink>
      <button
        type="button"
        class="owner-bottom-link owner-more-trigger"
        :class="{ active: moreMenuOpen || isMoreRoute }"
        :aria-expanded="moreMenuOpen"
        aria-controls="owner-more-menu"
        :aria-label="$t('common.open_menu')"
        @click="moreMenuOpen = !moreMenuOpen"
      >
        <MaskanIcon name="settings" size="24px" />
        <span aria-hidden="true">•••</span>
      </button>
    </nav>

    <Transition name="owner-menu">
      <nav
        v-if="moreMenuOpen"
        id="owner-more-menu"
        class="owner-more-menu"
        :aria-label="$t('owner.layout.owner_navigation')"
      >
        <NuxtLink
          :to="localePath('/owner/bookings')"
          class="owner-more-link"
          active-class="active"
          @click="closeMoreMenu"
        >
          <MaskanIcon name="calendar" size="22px" />
          <span>{{ $t('booking.incoming_bookings') }}</span>
        </NuxtLink>
        <NuxtLink
          :to="localePath('/owner/subscription')"
          class="owner-more-link"
          active-class="active"
          @click="closeMoreMenu"
        >
          <MaskanIcon name="stats" size="22px" />
          <span>{{ $t('subscription.title') }}</span>
        </NuxtLink>
        <NuxtLink
          :to="localePath('/owner/billing')"
          class="owner-more-link"
          active-class="active"
          @click="closeMoreMenu"
        >
          <MaskanIcon name="wallet" size="22px" />
          <span>{{ $t('billing.title') }}</span>
        </NuxtLink>
      </nav>
    </Transition>
  </div>
</template>

<script setup lang="ts">
const localePath = useLocalePath()
const { locale, setLocale } = useI18n()
const { toggleTheme } = useTheme()
const route = useRoute()
const moreMenuOpen = ref(false)

const isMoreRoute = computed(() =>
  ['/owner/bookings', '/owner/subscription', '/owner/billing'].some((path) => route.path.endsWith(path)),
)

watch(
  () => route.fullPath,
  () => {
    moreMenuOpen.value = false
  },
)

useHead({
  htmlAttrs: {
    dir: () => (locale.value === 'ar' ? 'rtl' : 'ltr'),
    lang: () => locale.value,
  },
})

function toggleLocale() {
  const nextLocale = locale.value === 'ar' ? 'en' : 'ar'
  setLocale(nextLocale)
  if (import.meta.client) {
    document.documentElement.setAttribute('dir', nextLocale === 'ar' ? 'rtl' : 'ltr')
    document.documentElement.setAttribute('lang', nextLocale)
  }
}

function closeMoreMenu() {
  moreMenuOpen.value = false
}
</script>

<style scoped>
.owner-layout {
  min-height: 100vh;
  background: var(--color-bg);
}

.owner-topbar {
  position: fixed;
  inset: 0 0 auto;
  height: var(--navbar-height);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-lg);
  padding: 0 var(--space-xl);
  background: var(--color-primary);
  box-shadow: var(--shadow-md);
}

[data-theme='dark'] .owner-topbar {
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}

.owner-logo {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
  color: #fff;
  font-weight: 800;
  font-size: var(--fs-lg);
  min-width: 0;
}

[data-theme='dark'] .owner-logo {
  color: var(--color-primary);
}

.owner-logo span {
  white-space: nowrap;
}

.owner-nav,
.owner-actions {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.owner-nav-link {
  color: rgba(255, 255, 255, 0.86);
  padding: 0.5rem 0.85rem;
  border-radius: var(--radius-sm);
  font-size: var(--fs-sm);
  font-weight: 700;
}

.owner-nav-link:hover,
.owner-nav-link.active {
  color: #fff;
  background: rgba(255, 255, 255, 0.12);
}

[data-theme='dark'] .owner-nav-link {
  color: var(--color-text-secondary);
}

[data-theme='dark'] .owner-nav-link:hover,
[data-theme='dark'] .owner-nav-link.active {
  color: var(--color-primary);
  background: rgba(92, 133, 197, 0.12);
}

.owner-add-btn {
  padding: 0.55rem 1rem;
  font-size: var(--fs-sm);
}

.owner-icon-btn {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: rgba(255, 255, 255, 0.1);
}

.owner-lang-btn {
  color: #fff;
  font-weight: 800;
}

.owner-main {
  min-height: 100vh;
  padding-top: calc(var(--navbar-height) + var(--space-xl));
  padding-bottom: var(--space-2xl);
}

.owner-bottom-nav {
  display: none;
}

.owner-more-menu {
  display: none;
}

@media (max-width: 760px) {
  .owner-topbar {
    padding: 0 var(--space-md);
  }

  .owner-nav,
  .owner-add-btn {
    display: none;
  }

  .owner-main {
    padding-bottom: calc(78px + var(--space-lg));
  }

  .owner-bottom-nav {
    position: fixed;
    left: var(--space-md);
    right: var(--space-md);
    bottom: var(--space-md);
    z-index: 1000;
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: var(--space-xs);
    padding: var(--space-xs);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
  }

  .owner-bottom-link {
    min-height: 58px;
    border-radius: var(--radius-md);
    display: grid;
    place-items: center;
    gap: 2px;
    color: var(--color-text-secondary);
    font-size: var(--fs-xs);
    font-weight: 800;
  }

  .owner-more-trigger {
    border: 0;
    background: transparent;
    font: inherit;
    cursor: pointer;
  }

  .owner-bottom-link.active {
    background: var(--color-cta-light);
    color: var(--color-cta);
  }

  .owner-more-menu {
    position: fixed;
    inset-inline: var(--space-md);
    bottom: calc(var(--space-md) + 74px);
    z-index: 999;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-xs);
    padding: var(--space-xs);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
  }

  .owner-more-link {
    min-width: 0;
    min-height: 64px;
    display: grid;
    place-items: center;
    align-content: center;
    gap: 3px;
    padding: var(--space-xs);
    border-radius: var(--radius-md);
    color: var(--color-text-secondary);
    font-size: var(--fs-xs);
    font-weight: 800;
    line-height: 1.25;
    text-align: center;
  }

  .owner-more-link span {
    overflow: hidden;
    max-width: 100%;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .owner-more-link.active,
  .owner-more-link:hover {
    background: var(--color-cta-light);
    color: var(--color-cta);
  }

  .owner-menu-enter-active,
  .owner-menu-leave-active {
    transition:
      opacity var(--transition-fast),
      transform var(--transition-fast);
  }

  .owner-menu-enter-from,
  .owner-menu-leave-to {
    opacity: 0;
    transform: translateY(8px);
  }
}
</style>
