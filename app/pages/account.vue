<template>
  <div class="account-page">
    <div class="container-md">
      <!-- Profile Header -->
      <div class="profile-header" id="profile-header">
        <div class="avatar-wrapper" @click="changeAvatar">
          <div class="avatar">
            <img v-if="user.avatar" :src="user.avatar" alt="avatar" class="avatar-img" />
            <span v-else class="avatar-placeholder">{{ user.initials }}</span>
          </div>
          <span class="avatar-edit">
            <MaskanIcon name="image" size="20px" />
          </span>
        </div>
        <div class="profile-name-edit">
          <input
            v-if="editingName"
            v-model="user.name"
            class="profile-name-input"
            @blur="saveName"
            @keyup.enter="saveName"
          />
          <h2 v-else class="profile-name" @click="editingName = true">
            {{ user.name }} <MaskanIcon name="editHome" size="18px" />
          </h2>
        </div>
      </div>

      <!-- Settings Section -->
      <div class="settings-section" id="settings-section">
        <h3 class="section-label">{{ $t('account_page.settings') }}</h3>

        <div v-if="statusMessage" class="status-message" :class="{ error: statusIsError }">
          {{ statusMessage }}
        </div>

        <!-- Theme -->
        <div class="setting-row">
          <span class="setting-label">
            <MaskanIcon name="theme" size="24px" />
            {{ $t('account_page.theme') }}
          </span>
          <div class="toggle-group toggle-sm">
            <button class="toggle-btn" :class="{ active: theme === 'light' }" @click="setAndPersistTheme('light')">
              {{ $t('account_page.theme_light') }}
            </button>
            <button class="toggle-btn" :class="{ active: theme === 'dark' }" @click="setAndPersistTheme('dark')">
              {{ $t('account_page.theme_dark') }}
            </button>
          </div>
        </div>

        <!-- Language -->
        <div class="setting-row">
          <span class="setting-label">
            <MaskanIcon name="globe" size="24px" />
            {{ $t('account_page.language') }}
          </span>
          <div class="toggle-group toggle-sm">
            <button class="toggle-btn" :class="{ active: locale === 'ar' }" @click="switchLang('ar')">العربية</button>
            <button class="toggle-btn" :class="{ active: locale === 'en' }" @click="switchLang('en')">English</button>
          </div>
        </div>
      </div>

      <!-- Account Settings -->
      <div class="settings-section" id="account-settings">
        <h3 class="section-label">{{ $t('account_page.account_settings') }}</h3>

        <!-- Account Info -->
        <div class="setting-card" role="button" tabindex="0" @click="showAccountInfo = true" @keydown.enter.prevent="showAccountInfo = true" id="account-info-btn">
          <span class="setting-card-label">
            <MaskanIcon name="account" size="24px" />
            {{ $t('account_page.account_info') }}
          </span>
          <span class="chevron">‹</span>
        </div>

        <!-- Change Password -->
        <div class="setting-card" role="button" tabindex="0" @click="showChangePassword = true" @keydown.enter.prevent="showChangePassword = true" id="change-password-btn">
          <span class="setting-card-label">
            <MaskanIcon name="shield" size="24px" />
            {{ $t('account_page.change_password') }}
          </span>
          <span class="chevron">‹</span>
        </div>
      </div>

      <!-- Logout -->
      <button class="btn btn-ghost btn-block logout-btn" id="logout-btn" @click="handleLogout">
        {{ $t('nav.logout') }}
      </button>
    </div>

    <!-- Account Info Modal -->
    <Teleport to="body">
      <div v-if="showAccountInfo" class="modal-overlay" @click.self="showAccountInfo = false">
        <div class="modal-content">
          <button class="modal-close" @click="showAccountInfo = false">✕</button>
          <h2 class="modal-title">{{ $t('account_page.account_info') }}</h2>

          <div class="info-row">
            <label class="form-label">{{ $t('auth.phone') }}</label>
            <div class="info-value" dir="ltr">+962{{ user.phone || '—' }}</div>
          </div>

          <div class="info-row">
            <label class="form-label">{{ $t('auth.email') }}</label>
            <div v-if="user.email" class="info-value" dir="ltr">{{ user.email }}</div>
            <div v-else class="info-prompt">
              <p>{{ $t('account_page.add_email_prompt') }}</p>
              <input v-model="newEmail" type="email" class="form-input" dir="ltr" placeholder="example@mail.com" />
              <button class="btn btn-primary btn-block" style="margin-top: 0.5rem" :disabled="isLoading" @click="saveEmail">{{ isLoading ? $t('common.saving') : $t('common.save') }}</button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Change Password Modal -->
    <Teleport to="body">
      <div v-if="showChangePassword" class="modal-overlay" @click.self="showChangePassword = false">
        <div class="modal-content">
          <button class="modal-close" @click="showChangePassword = false">✕</button>
          <h2 class="modal-title">{{ $t('account_page.change_password') }}</h2>

          <div class="form-group">
            <label class="form-label">{{ $t('account_page.current_password') }}</label>
            <input type="password" class="form-input" v-model="pwForm.current" />
          </div>
          <div class="form-group">
            <label class="form-label">{{ $t('account_page.new_password') }}</label>
            <input type="password" class="form-input" v-model="pwForm.newPw" />
          </div>
          <div class="form-group">
            <label class="form-label">{{ $t('account_page.confirm_new_password') }}</label>
            <input type="password" class="form-input" v-model="pwForm.confirm" />
          </div>
          <button class="btn btn-primary btn-block">{{ $t('common.confirm') }}</button>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  layout: 'default',
  middleware: 'auth',
})

const { locale, setLocale, t } = useI18n()
const { theme, setTheme } = useTheme()
const { user: authUser, isLoading, loadStoredSession, updateProfile, logout } = useAuth()

useHead({ title: () => `${t('account_page.title')} — ${t('app.name')}` })

const user = reactive({
  name: '',
  phone: '',
  email: '',
  avatar: null as string | null,
  initials: '',
})

const editingName = ref(false)
const showAccountInfo = ref(false)
const showChangePassword = ref(false)
const newEmail = ref('')
const pwForm = reactive({ current: '', newPw: '', confirm: '' })
const statusMessage = ref('')
const statusIsError = ref(false)

onMounted(async () => {
  const profile = await loadStoredSession()
  syncUser(profile)
})

watch(authUser, (profile) => syncUser(profile), { immediate: true })

function syncUser(profile = authUser.value) {
  if (!profile) {
    user.name = t('account_page.guest_name')
    user.phone = ''
    user.email = ''
    user.avatar = null
    user.initials = locale.value === 'ar' ? 'م' : 'M'
    return
  }

  const fullName = [profile.firstName, profile.lastName].filter(Boolean).join(' ').trim()
  user.name = fullName || t('account_page.guest_name')
  user.phone = profile.phone || ''
  user.email = profile.email || ''
  user.avatar = profile.avatar || null
  user.initials = initialsFor(user.name)
  newEmail.value = user.email
}

const switchLang = (lang: string) => {
  setLocale(lang)
  if (import.meta.client) {
    document.documentElement.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr')
    document.documentElement.setAttribute('lang', lang)
  }
  updateProfile({ preferredLanguage: lang as 'ar' | 'en' })
}

const changeAvatar = () => {
  showStatus(t('account_page.upload_avatar_later'), true)
}

async function saveName() {
  editingName.value = false
  const [firstName, ...rest] = user.name.trim().split(/\s+/)
  const result = await updateProfile({
    firstName: firstName || user.name,
    lastName: rest.join(' '),
  })
  showStatus(result.success ? t('account_page.profile_saved') : t('account_page.profile_error'), !result.success)
}

async function saveEmail() {
  const result = await updateProfile({ email: newEmail.value })
  showStatus(result.success ? t('account_page.profile_saved') : t('account_page.profile_error'), !result.success)
}

function setAndPersistTheme(nextTheme: 'light' | 'dark') {
  setTheme(nextTheme)
  updateProfile({ preferredTheme: nextTheme })
}

function showStatus(message: string, isError = false) {
  statusMessage.value = message
  statusIsError.value = isError
  window.setTimeout(() => {
    statusMessage.value = ''
    statusIsError.value = false
  }, 3000)
}

function initialsFor(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

const handleLogout = async () => {
  await logout()
}
</script>

<style scoped>
.account-page {
  min-height: 100vh;
  background: var(--color-bg);
}

.profile-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--space-xl) 0;
  gap: var(--space-md);
}

.avatar-wrapper {
  position: relative;
  cursor: pointer;
}

.avatar {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  background: var(--color-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border: 3px solid var(--color-cta);
}

.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-placeholder {
  color: #fff;
  font-size: var(--fs-2xl);
  font-weight: 700;
}

.avatar-edit {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--color-cta);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  border: 2px solid var(--color-bg);
}

.profile-name {
  font-size: var(--fs-xl);
  font-weight: 700;
  color: var(--color-text-primary);
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.edit-icon {
  font-size: 14px;
  opacity: 0.5;
}

.profile-name-input {
  font-size: var(--fs-xl);
  font-weight: 700;
  color: var(--color-text-primary);
  background: transparent;
  border: none;
  border-bottom: 2px solid var(--color-cta);
  text-align: center;
  outline: none;
  padding: 4px 0;
}

.settings-section {
  margin-bottom: var(--space-xl);
}

.section-label {
  font-size: var(--fs-sm);
  font-weight: 700;
  color: var(--color-text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: var(--space-md);
}

.status-message {
  background: rgba(16, 185, 129, 0.12);
  color: var(--color-success);
  border: 1px solid rgba(16, 185, 129, 0.25);
  padding: var(--space-md);
  border-radius: var(--radius-md);
  margin-bottom: var(--space-md);
  font-size: var(--fs-sm);
  font-weight: 700;
}

.status-message.error {
  background: rgba(239, 68, 68, 0.12);
  color: var(--color-error);
  border-color: rgba(239, 68, 68, 0.25);
}

.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-md);
  background: var(--color-surface);
  border-radius: var(--radius-md);
  margin-bottom: var(--space-sm);
  border: 1px solid var(--color-border-light);
}

.setting-label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  font-weight: 500;
  color: var(--color-text-primary);
  font-size: var(--fs-sm);
}

.toggle-sm {
  padding: 3px;
}

.toggle-sm .toggle-btn {
  padding: 0.4rem 0.8rem;
  font-size: var(--fs-xs);
}

.setting-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-md) var(--space-lg);
  background: var(--color-surface);
  border-radius: var(--radius-md);
  margin-bottom: var(--space-sm);
  border: 1px solid var(--color-border-light);
  cursor: pointer;
  transition: all var(--transition-fast);
  font-weight: 500;
  color: var(--color-text-primary);
}

.setting-card:hover {
  background: var(--color-surface-hover);
}

.setting-card-label {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
}

.chevron {
  color: var(--color-text-tertiary);
  font-size: var(--fs-lg);
}

[dir="ltr"] .chevron {
  transform: rotate(180deg);
}

.logout-btn {
  color: var(--color-error);
  font-weight: 600;
  margin-top: var(--space-lg);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
}

.modal-title {
  font-size: var(--fs-xl);
  font-weight: 700;
  text-align: center;
  margin-bottom: var(--space-xl);
  color: var(--color-text-primary);
}

.info-row {
  margin-bottom: var(--space-lg);
}

.info-value {
  padding: 0.75rem 1rem;
  background: var(--color-bg);
  border-radius: var(--radius-sm);
  color: var(--color-text-primary);
  font-weight: 500;
}

.info-prompt p {
  font-size: var(--fs-sm);
  color: var(--color-cta);
  margin-bottom: var(--space-sm);
}
</style>
