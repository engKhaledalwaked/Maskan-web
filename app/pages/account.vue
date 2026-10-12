<template>
  <div class="account-page">
    <div class="container-md">
      <!-- Profile Header -->
      <div class="profile-header" id="profile-header">
        <button
          type="button"
          class="avatar-wrapper"
          :aria-label="$t('account_page.change_avatar')"
          :disabled="isUploadingAvatar"
          @click="triggerAvatarPicker"
        >
          <div class="avatar">
            <img v-if="user.avatar" :src="user.avatar" :alt="user.name" class="avatar-img" />
            <span v-else class="avatar-placeholder">{{ user.initials }}</span>
            <div v-if="isUploadingAvatar" class="avatar-uploading">
              <span>...</span>
            </div>
          </div>
          <span class="avatar-edit">
            <MaskanIcon name="image" size="20px" />
          </span>
        </button>
        <input
          ref="avatarInput"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          class="hidden-input"
          @change="onAvatarSelected"
        />
        <div class="profile-name-edit">
          <input
            v-if="editingName"
            v-model="user.name"
            class="profile-name-input"
            :aria-label="$t('account_page.edit_name')"
            autocomplete="name"
            @blur="saveName"
            @keyup.enter="saveName"
          />
          <button
            v-else
            type="button"
            class="profile-name"
            :aria-label="$t('account_page.edit_name')"
            @click="editingName = true"
          >
            {{ user.name }} <MaskanIcon name="editHome" size="18px" />
          </button>
        </div>
        <div class="profile-badges">
          <span class="profile-role-badge"
            ><MaskanIcon name="account" size="16px" /> {{ $t('account_page.tenant_role') }}</span
          >
          <span class="profile-verification-badge" :class="`is-${identityStatus}`">
            <MaskanIcon :name="identityStatus === 'verified' ? 'check' : 'shield'" size="16px" />
            {{ identityLabel }}
          </span>
        </div>
      </div>

      <!-- Settings Section -->
      <div class="settings-section" id="settings-section">
        <h3 class="section-label">{{ $t('account_page.settings') }}</h3>

        <div
          v-if="statusMessage"
          class="status-message"
          :class="{ error: statusIsError }"
          :role="statusIsError ? 'alert' : 'status'"
        >
          {{ statusMessage }}
        </div>

        <!-- Theme -->
        <div class="setting-row">
          <span class="setting-label">
            <ThemeModeIcon size="26px" />
            {{ $t('account_page.theme') }}
          </span>
          <div class="toggle-group toggle-sm" role="group" :aria-label="$t('account_page.theme')">
            <button
              type="button"
              class="toggle-btn"
              :class="{ active: theme === 'light' }"
              :aria-pressed="theme === 'light'"
              @click="setAndPersistTheme('light')"
            >
              <ThemeModeIcon mode="light" size="20px" />
              {{ $t('account_page.theme_light') }}
            </button>
            <button
              type="button"
              class="toggle-btn"
              :class="{ active: theme === 'dark' }"
              :aria-pressed="theme === 'dark'"
              @click="setAndPersistTheme('dark')"
            >
              <ThemeModeIcon mode="dark" size="20px" />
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
          <div class="toggle-group toggle-sm" role="group" :aria-label="$t('account_page.language')">
            <button
              type="button"
              class="toggle-btn"
              :class="{ active: locale === 'ar' }"
              :aria-pressed="locale === 'ar'"
              @click="switchLang('ar')"
            >
              العربية
            </button>
            <button
              type="button"
              class="toggle-btn"
              :class="{ active: locale === 'en' }"
              :aria-pressed="locale === 'en'"
              @click="switchLang('en')"
            >
              English
            </button>
          </div>
        </div>
      </div>

      <!-- Account Settings -->
      <div class="settings-section" id="account-settings">
        <h3 class="section-label">{{ $t('account_page.account_settings') }}</h3>

        <!-- Account Info -->
        <button type="button" class="setting-card" @click="showAccountInfo = true" id="account-info-btn">
          <span class="setting-card-label">
            <MaskanIcon name="account" size="24px" />
            {{ $t('account_page.account_info') }}
          </span>
          <span class="chevron">‹</span>
        </button>

        <!-- Change Password -->
        <button type="button" class="setting-card" @click="showChangePassword = true" id="change-password-btn">
          <span class="setting-card-label">
            <MaskanIcon name="shield" size="24px" />
            {{ $t('account_page.change_password') }}
          </span>
          <span class="chevron">‹</span>
        </button>
      </div>

      <!-- ID Verification -->
      <div class="settings-section" id="id-verification">
        <h3 class="section-label">{{ $t('id_docs.section_title') }}</h3>

        <div
          v-if="identityStatus === 'missing' || identityStatus === 'rejected'"
          class="id-warning"
          :class="{ rejected: identityStatus === 'rejected' }"
        >
          <MaskanIcon name="shield" size="22px" />
          <span>
            {{ identityStatus === 'rejected' ? $t('id_docs.rejected_warning') : $t('id_docs.required_warning') }}
            <small v-if="identityStatus === 'rejected' && authUser?.identityRejectionReason">{{
              authUser.identityRejectionReason
            }}</small>
          </span>
        </div>

        <button type="button" class="setting-card" @click="showIdModal = true" id="id-docs-btn">
          <span class="setting-card-label">
            <MaskanIcon name="account" size="24px" />
            {{ hasId ? $t('id_docs.manage') : $t('id_docs.add') }}
          </span>
          <span class="id-status" :class="identityStatus">
            {{ identityLabel }}
          </span>
        </button>
      </div>

      <!-- Tenant shortcuts -->
      <div class="settings-section" id="tenant-shortcuts">
        <h3 class="section-label">{{ $t('account_page.help_and_privacy') }}</h3>
        <NuxtLink :to="localePath('/notifications')" class="setting-card">
          <span class="setting-card-label"><MaskanIcon name="bell" size="24px" />{{ $t('nav.notifications') }}</span>
          <span class="chevron" aria-hidden="true">‹</span>
        </NuxtLink>
        <NuxtLink :to="localePath('/bookings')" class="setting-card">
          <span class="setting-card-label"
            ><MaskanIcon name="calendar" size="24px" />{{ $t('booking.my_bookings') }}</span
          >
          <span class="chevron" aria-hidden="true">‹</span>
        </NuxtLink>
        <button type="button" class="setting-card" @click="showPrivacy = true">
          <span class="setting-card-label"
            ><MaskanIcon name="shield" size="24px" />{{ $t('account_page.privacy') }}</span
          >
          <span class="chevron" aria-hidden="true">‹</span>
        </button>
        <a class="setting-card" href="mailto:support@maskan.app">
          <span class="setting-card-label"
            ><MaskanIcon name="support" size="24px" />{{ $t('account_page.contact_support') }}</span
          >
          <bdi class="support-email">support@maskan.app</bdi>
        </a>
      </div>

      <!-- Logout -->
      <button type="button" class="btn btn-ghost btn-block logout-btn" id="logout-btn" @click="handleLogout">
        {{ $t('nav.logout') }}
      </button>
    </div>

    <AccountInfoDialog
      v-model="showAccountInfo"
      :phone="user.phone"
      :email="user.email"
      @saved="onAccountInfoSaved"
      @error="(message) => showStatus(message, true)"
    />
    <ChangePasswordDialog v-model="showChangePassword" :phone="user.phone" :email="user.email" @saved="showStatus" />
    <IdVerificationModal v-model="showIdModal" @verified="onIdVerified" />
    <PrivacyDialog v-model="showPrivacy" />
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  layout: 'default',
  middleware: 'auth',
})

const { locale, setLocale, t } = useI18n()
const route = useRoute()
const localePath = useLocalePath()
const { theme, setTheme } = useTheme()
const { user: authUser, loadStoredSession, updateProfile, logout } = useAuth()

useHead({ title: () => `${t('account_page.title')} — ${t('app.name')}` })

const user = reactive({
  name: '',
  phone: '',
  email: '',
  avatar: null as string | null,
  initials: '',
})

const editingName = ref(false)
const showIdModal = ref(false)
const hasId = computed(() => !!authUser.value?.hasIdDocuments)
const identityStatus = computed<'missing' | 'pending' | 'verified' | 'rejected'>(() => {
  if (authUser.value?.identityStatus) return authUser.value.identityStatus
  if (!authUser.value?.hasIdDocuments) return 'missing'
  return authUser.value?.verified ? 'verified' : 'pending'
})
const identityLabel = computed(() => t(`id_docs.status_${identityStatus.value}`))
const avatarInput = ref<HTMLInputElement>()
const isUploadingAvatar = ref(false)
const showAccountInfo = ref(false)
const showChangePassword = ref(false)
const showPrivacy = ref(false)
const statusMessage = ref('')
const statusIsError = ref(false)

onMounted(async () => {
  const profile = await loadStoredSession()
  syncUser(profile)
  if (route.query.verify === 'id') showIdModal.value = true
})

async function onIdVerified() {
  await loadStoredSession()
  showStatus(t('id_docs.saved'), false)

  const returnTo = Array.isArray(route.query.returnTo) ? route.query.returnTo[0] : route.query.returnTo
  if (typeof returnTo === 'string' && isSafeTenantPath(returnTo)) {
    await navigateTo(returnTo)
  }
}

function isSafeTenantPath(value: string) {
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return false
  const pathname = (value.split(/[?#]/, 1)[0] || '').replace(/^\/(ar|en)(?=\/|$)/, '')
  return pathname !== '/owner' && !pathname.startsWith('/owner/')
}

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
  user.phone = (profile.phone || '').replace(/^\+?962/, '').replace(/^0/, '')
  user.email = profile.email || ''
  user.avatar = profile.avatar || null
  user.initials = initialsFor(user.name)
}

const switchLang = (lang: 'ar' | 'en') => {
  setLocale(lang)
  if (import.meta.client) {
    document.documentElement.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr')
    document.documentElement.setAttribute('lang', lang)
  }
  updateProfile({ preferredLanguage: lang as 'ar' | 'en' })
}

const { uploadAvatar } = useStorageUpload()

function triggerAvatarPicker() {
  if (isUploadingAvatar.value) return
  avatarInput.value?.click()
}

async function onAvatarSelected(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (!authUser.value?.id) {
    showStatus(t('account_page.profile_error'), true)
    return
  }

  isUploadingAvatar.value = true
  try {
    const upload = await uploadAvatar(file, authUser.value.id)
    if (!upload.success || !upload.url) {
      showStatus(upload.error || t('account_page.profile_error'), true)
      return
    }

    const result = await updateProfile({ avatar: upload.url })
    if (result.success) {
      user.avatar = upload.url
      showStatus(t('account_page.profile_saved'), false)
    } else {
      showStatus(result.error || t('account_page.profile_error'), true)
    }
  } finally {
    isUploadingAvatar.value = false
    if (avatarInput.value) avatarInput.value.value = ''
  }
}

async function saveName() {
  editingName.value = false
  const [firstName, ...rest] = user.name.trim().split(/\s+/)
  const lastName = rest.join(' ') || authUser.value?.lastName || ''
  const result = await updateProfile({
    firstName: firstName || user.name,
    lastName,
  })
  showStatus(result.success ? t('account_page.profile_saved') : t('account_page.profile_error'), !result.success)
}

function onAccountInfoSaved(message: string) {
  showStatus(message)
  syncUser()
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
  margin-bottom: var(--space-xl);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.avatar-wrapper {
  position: relative;
  cursor: pointer;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
}

.avatar-wrapper:disabled {
  cursor: wait;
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

.avatar-uploading {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.45);
  color: #fff;
  font-weight: 700;
  font-size: var(--fs-lg);
}

.hidden-input {
  display: none;
}

.avatar-placeholder {
  color: #fff;
  font-size: var(--fs-2xl);
  font-weight: 700;
}

.avatar-edit {
  position: absolute;
  bottom: 0;
  inset-inline-end: 0;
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
  padding: 0.2rem 0.45rem;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
}

.profile-name:hover {
  background: var(--color-bg);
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

.profile-badges {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-xs);
}
.profile-role-badge,
.profile-verification-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0.3rem 0.65rem;
  border-radius: var(--radius-full);
  font-size: var(--fs-xs);
  font-weight: 800;
}
.profile-role-badge {
  color: var(--color-primary);
  background: var(--color-bg);
}
.profile-verification-badge.is-verified {
  color: var(--color-success);
  background: rgba(16, 185, 129, 0.12);
}
.profile-verification-badge.is-missing {
  color: var(--color-warning);
  background: rgba(245, 158, 11, 0.12);
}
.profile-verification-badge.is-pending {
  color: var(--color-cta);
  background: color-mix(in srgb, var(--color-cta) 13%, transparent);
}
.profile-verification-badge.is-rejected {
  color: var(--color-error);
  background: color-mix(in srgb, var(--color-error) 12%, transparent);
}

.settings-section {
  margin-bottom: var(--space-xl);
  padding: var(--space-md);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-lg);
  background: color-mix(in srgb, var(--color-surface) 72%, transparent);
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
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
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
  width: 100%;
  font: inherit;
  text-align: start;
  text-decoration: none;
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

[dir='ltr'] .chevron {
  transform: rotate(180deg);
}

.logout-btn {
  color: var(--color-error);
  font-weight: 600;
  margin-top: var(--space-lg);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
}
.id-warning {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  background: rgba(245, 158, 11, 0.12);
  color: var(--color-warning);
  border: 1px solid rgba(245, 158, 11, 0.25);
  padding: var(--space-md);
  border-radius: var(--radius-md);
  margin-bottom: var(--space-sm);
  font-size: var(--fs-sm);
  font-weight: 600;
}

.id-warning.rejected {
  color: var(--color-error);
  border-color: color-mix(in srgb, var(--color-error) 28%, transparent);
  background: color-mix(in srgb, var(--color-error) 11%, transparent);
}
.id-warning span {
  display: grid;
  gap: 0.25rem;
}
.id-warning small {
  color: inherit;
  font-weight: 500;
}

.id-status {
  font-size: var(--fs-xs);
  font-weight: 700;
  padding: 0.2rem 0.6rem;
  border-radius: var(--radius-full);
}

.id-status.ok,
.id-status.verified {
  background: rgba(16, 185, 129, 0.12);
  color: var(--color-success);
}

.id-status.missing {
  background: rgba(245, 158, 11, 0.12);
  color: var(--color-warning);
}

.id-status.pending {
  color: var(--color-cta);
  background: color-mix(in srgb, var(--color-cta) 13%, transparent);
}
.id-status.rejected {
  color: var(--color-error);
  background: color-mix(in srgb, var(--color-error) 12%, transparent);
}
.support-email {
  color: var(--color-text-tertiary);
  font-size: var(--fs-xs);
}
</style>
