<template>
  <div class="owner-account-page">
    <div class="container-md">
      <section class="profile-panel">
        <button class="avatar-button" type="button" @click="avatarInput?.click()">
          <img v-if="avatarPreview" :src="avatarPreview" alt="" />
          <span v-else>{{ initials }}</span>
          <small>{{ $t('owner.account.change') }}</small>
        </button>
        <input ref="avatarInput" class="hidden-input" type="file" accept="image/*" @change="previewAvatar" />

        <div class="name-block">
          <input v-if="editingName" v-model="displayName" class="name-input" @keyup.enter="saveName" @blur="saveName" />
          <button v-else class="name-button" type="button" @click="editingName = true">
            {{ displayName || $t('owner.account.fallback_name') }}
            <MaskanIcon name="editHome" size="18px" />
          </button>
          <p>{{ $t('owner.account.role') }}</p>
        </div>
      </section>

      <section class="settings-panel">
        <h2>{{ $t('account_page.settings') }}</h2>
        <div class="setting-row">
          <span>
            <ThemeModeIcon size="26px" />
            {{ $t('account_page.theme') }}
          </span>
          <div class="toggle-group small-toggle">
            <button
              class="toggle-btn"
              type="button"
              :class="{ active: theme === 'light' }"
              @click="setAndPersistTheme('light')"
            >
              <ThemeModeIcon mode="light" size="20px" />
              {{ $t('account_page.theme_light') }}
            </button>
            <button
              class="toggle-btn"
              type="button"
              :class="{ active: theme === 'dark' }"
              @click="setAndPersistTheme('dark')"
            >
              <ThemeModeIcon mode="dark" size="20px" />
              {{ $t('account_page.theme_dark') }}
            </button>
          </div>
        </div>
        <div class="setting-row">
          <span>
            <MaskanIcon name="globe" size="22px" />
            {{ $t('account_page.language') }}
          </span>
          <div class="toggle-group small-toggle">
            <button class="toggle-btn" type="button" :class="{ active: locale === 'ar' }" @click="switchLang('ar')">
              العربية
            </button>
            <button class="toggle-btn" type="button" :class="{ active: locale === 'en' }" @click="switchLang('en')">
              English
            </button>
          </div>
        </div>
      </section>

      <section class="settings-panel">
        <h2>{{ $t('account_page.account_settings') }}</h2>
        <button class="setting-card" type="button" @click="showAccountInfo = true">
          <span>
            <MaskanIcon name="account" size="22px" />
            {{ $t('account_page.account_info') }}
          </span>
          <b>‹</b>
        </button>
        <button class="setting-card" type="button" @click="showChangePassword = true">
          <span>
            <MaskanIcon name="shield" size="22px" />
            {{ $t('account_page.change_password') }}
          </span>
          <b>‹</b>
        </button>
        <NuxtLink :to="localePath('/owner/properties/new')" class="setting-card add-property-link">
          <span>
            <MaskanIcon name="addHome" size="22px" />
            {{ $t('owner.layout.add_property') }}
          </span>
          <b>‹</b>
        </NuxtLink>
      </section>

      <button class="btn btn-ghost btn-block logout-btn" type="button" @click="logout">{{ $t('nav.logout') }}</button>
    </div>

    <Teleport to="body">
      <div v-if="showAccountInfo" class="modal-overlay" @click.self="showAccountInfo = false">
        <div class="modal-content">
          <button class="modal-close" type="button" @click="showAccountInfo = false">×</button>
          <h2 class="modal-title">{{ $t('account_page.account_info') }}</h2>
          <div class="info-row">
            <label class="form-label">{{ $t('auth.phone') }}</label>
            <div class="info-value" :dir="authUser?.phone ? 'ltr' : 'auto'">
              {{ authUser?.phone || $t('owner.account.unregistered') }}
            </div>
          </div>
          <div class="info-row">
            <label class="form-label">{{ $t('auth.email') }}</label>
            <div class="info-value" :dir="authUser?.email ? 'ltr' : 'auto'">
              {{ authUser?.email || $t('owner.account.unregistered') }}
            </div>
            <p v-if="!authUser?.email" class="hint">{{ $t('owner.account.email_hint') }}</p>
          </div>
        </div>
      </div>
    </Teleport>

    <Teleport to="body">
      <div v-if="showChangePassword" class="modal-overlay" @click.self="showChangePassword = false">
        <div class="modal-content">
          <button class="modal-close" type="button" @click="showChangePassword = false">×</button>
          <h2 class="modal-title">{{ $t('account_page.change_password') }}</h2>
          <div class="form-group">
            <label class="form-label">{{ $t('account_page.current_password') }}</label>
            <input v-model="passwordForm.current" type="password" class="form-input" />
          </div>
          <div class="form-group">
            <label class="form-label">{{ $t('account_page.new_password') }}</label>
            <input v-model="passwordForm.next" type="password" class="form-input" />
          </div>
          <div class="form-group">
            <label class="form-label">{{ $t('account_page.confirm_new_password') }}</label>
            <input v-model="passwordForm.confirm" type="password" class="form-input" />
          </div>
          <p class="hint">{{ $t('owner.account.otp_hint') }}</p>
          <button class="btn btn-primary btn-block" type="button" @click="showChangePassword = false">
            {{ $t('common.save') }}
          </button>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  layout: 'owner',
  middleware: 'owner',
})

const localePath = useLocalePath()
const { locale, setLocale, t } = useI18n()
const { theme, setTheme } = useTheme()
const { user: authUser, loadStoredSession, updateProfile, logout } = useAuth()

useHead({ title: () => t('owner.account.title') })

const avatarInput = ref<HTMLInputElement>()
const avatarPreview = ref('')
const displayName = ref('')
const editingName = ref(false)
const showAccountInfo = ref(false)
const showChangePassword = ref(false)
const passwordForm = reactive({ current: '', next: '', confirm: '' })

const initials = computed(() => {
  const name = displayName.value || (locale.value === 'ar' ? 'م' : 'M')
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
})

onMounted(async () => {
  const profile = await loadStoredSession()
  syncName(profile)
})

watch(authUser, (profile) => syncName(profile), { immediate: true })

function syncName(profile = authUser.value) {
  displayName.value = [profile?.firstName, profile?.lastName].filter(Boolean).join(' ')
}

async function saveName() {
  editingName.value = false
  const [firstName, ...rest] = displayName.value.trim().split(/\s+/)
  await updateProfile({
    firstName: firstName || displayName.value,
    lastName: rest.join(' '),
  })
}

function previewAvatar(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file || !file.type.startsWith('image/')) return
  const reader = new FileReader()
  reader.onload = () => {
    avatarPreview.value = reader.result as string
  }
  reader.readAsDataURL(file)
}

function switchLang(lang: 'ar' | 'en') {
  setLocale(lang)
  if (import.meta.client) {
    document.documentElement.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr')
    document.documentElement.setAttribute('lang', lang)
  }
  updateProfile({ preferredLanguage: lang })
}

function setAndPersistTheme(nextTheme: 'light' | 'dark') {
  setTheme(nextTheme)
  updateProfile({ preferredTheme: nextTheme })
}
</script>

<style scoped>
.profile-panel,
.settings-panel {
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-card);
  padding: var(--space-lg);
  margin-bottom: var(--space-lg);
}

.profile-panel {
  display: grid;
  place-items: center;
  text-align: center;
  gap: var(--space-md);
}

.avatar-button {
  position: relative;
  width: 106px;
  height: 106px;
  border-radius: 50%;
  overflow: hidden;
  display: grid;
  place-items: center;
  background: var(--color-primary);
  color: #fff;
  font-size: var(--fs-2xl);
  font-weight: 800;
  border: 3px solid var(--color-cta);
}

.avatar-button img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-button small {
  position: absolute;
  inset: auto 0 0;
  background: rgba(0, 0, 0, 0.55);
  font-size: var(--fs-xs);
  padding: 2px;
}

.hidden-input {
  display: none;
}

.name-button,
.name-input {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-xs);
  color: var(--color-text-primary);
  background: transparent;
  font-size: var(--fs-xl);
  font-weight: 800;
}

.name-input {
  border: none;
  border-bottom: 2px solid var(--color-cta);
  text-align: center;
  outline: none;
}

.name-block p,
.hint {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.settings-panel h2 {
  font-size: var(--fs-lg);
  margin-bottom: var(--space-md);
}

.setting-row,
.setting-card {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  padding: var(--space-md);
  border-radius: var(--radius-md);
  background: var(--color-bg);
  color: var(--color-text-primary);
  margin-bottom: var(--space-sm);
}

.setting-row span,
.setting-card span {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
  font-weight: 800;
}

[dir='ltr'] .setting-card b {
  transform: rotate(180deg);
}

.small-toggle {
  max-width: 230px;
}

.small-toggle .toggle-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
}

.add-property-link {
  color: var(--color-cta);
}

.logout-btn {
  color: var(--color-error);
  border: 1px solid var(--color-border);
}

.info-row {
  margin-bottom: var(--space-lg);
}

.info-value {
  padding: 0.75rem 1rem;
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  color: var(--color-text-primary);
  font-weight: 800;
}
</style>
