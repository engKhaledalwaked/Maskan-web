<template>
  <div class="admin-layout">
    <header class="admin-topbar">
      <NuxtLink :to="localePath('/admin')" class="admin-logo">
        <BrandLogo size="34px" />
        <span>Maskan Admin</span>
      </NuxtLink>

      <nav class="admin-nav">
        <NuxtLink :to="localePath('/admin')" class="admin-nav-link" active-class="active">
          {{ $t('admin.overview') }}
        </NuxtLink>
        <NuxtLink :to="localePath('/admin/host-requests')" class="admin-nav-link" active-class="active">
          {{ $t('admin.host_requests') }}
        </NuxtLink>
        <NuxtLink :to="localePath('/admin/users')" class="admin-nav-link" active-class="active">
          {{ $t('admin.users') }}
        </NuxtLink>
        <NuxtLink :to="localePath('/admin/properties')" class="admin-nav-link" active-class="active">
          {{ $t('admin.properties') }}
        </NuxtLink>
      </nav>

      <div class="admin-actions">
        <button class="admin-icon-btn" @click="toggleLocale" :aria-label="$t('common.toggle_theme')">
          {{ locale === 'ar' ? 'EN' : 'ع' }}
        </button>
        <button class="admin-icon-btn" @click="toggleTheme" :aria-label="$t('common.toggle_theme')">
          <ThemeModeIcon size="26px" />
        </button>
      </div>
    </header>

    <main class="admin-main">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
const localePath = useLocalePath()
const { locale, setLocale } = useI18n()
const { toggleTheme } = useTheme()

useHead({
  htmlAttrs: {
    dir: () => (locale.value === 'ar' ? 'rtl' : 'ltr'),
    lang: () => locale.value,
  },
})

function toggleLocale() {
  const next = locale.value === 'ar' ? 'en' : 'ar'
  setLocale(next)
  if (import.meta.client) {
    document.documentElement.setAttribute('dir', next === 'ar' ? 'rtl' : 'ltr')
    document.documentElement.setAttribute('lang', next)
  }
}
</script>

<style scoped>
.admin-layout {
  min-height: 100vh;
  background: var(--color-bg);
}

.admin-topbar {
  position: fixed;
  inset: 0 0 auto;
  height: var(--navbar-height);
  z-index: 1000;
  background: var(--color-primary);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  padding: 0 var(--space-xl);
  box-shadow: var(--shadow-md);
}

.admin-logo {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
  color: #fff;
  font-weight: 800;
  font-size: var(--fs-md);
}

.admin-nav {
  display: flex;
  gap: var(--space-xs);
}
.admin-nav-link {
  color: rgba(255, 255, 255, 0.85);
  padding: 0.5rem 0.85rem;
  border-radius: var(--radius-sm);
  font-size: var(--fs-sm);
  font-weight: 700;
}
.admin-nav-link:hover,
.admin-nav-link.active {
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
}

.admin-actions {
  display: flex;
  gap: var(--space-sm);
}
.admin-icon-btn {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  font-weight: 700;
  border: none;
  cursor: pointer;
}

.admin-main {
  min-height: 100vh;
  padding-top: calc(var(--navbar-height) + var(--space-xl));
  padding-bottom: var(--space-2xl);
}

@media (max-width: 760px) {
  .admin-topbar {
    padding: 0 var(--space-md);
  }
  .admin-nav {
    overflow-x: auto;
  }
}
</style>
