<template>
  <div class="account-page">
    <div class="container-md">
      <!-- Profile Header -->
      <div class="profile-header" id="profile-header">
        <div class="avatar-wrapper" @click="triggerAvatarPicker">
          <div class="avatar">
            <img v-if="user.avatar" :src="user.avatar" alt="avatar" class="avatar-img" />
            <span v-else class="avatar-placeholder">{{ user.initials }}</span>
            <div v-if="isUploadingAvatar" class="avatar-uploading">
              <span>...</span>
            </div>
          </div>
          <span class="avatar-edit">
            <MaskanIcon name="image" size="20px" />
          </span>
        </div>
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
            @blur="saveName"
            @keyup.enter="saveName"
          />
          <h2 v-else class="profile-name" @click="editingName = true">
            {{ user.name }} <MaskanIcon name="editHome" size="18px" />
          </h2>
        </div>
        <div class="profile-badges">
          <span class="profile-role-badge"><MaskanIcon name="account" size="16px" /> {{ $t('account_page.tenant_role') }}</span>
          <span class="profile-verification-badge" :class="hasId ? 'is-verified' : 'is-missing'">
            <MaskanIcon :name="hasId ? 'check' : 'shield'" size="16px" />
            {{ hasId ? $t('account_page.identity_verified') : $t('account_page.identity_incomplete') }}
          </span>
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
            <ThemeModeIcon size="26px" />
            {{ $t('account_page.theme') }}
          </span>
          <div class="toggle-group toggle-sm">
            <button class="toggle-btn" :class="{ active: theme === 'light' }" @click="setAndPersistTheme('light')">
              <ThemeModeIcon mode="light" size="20px" />
              {{ $t('account_page.theme_light') }}
            </button>
            <button class="toggle-btn" :class="{ active: theme === 'dark' }" @click="setAndPersistTheme('dark')">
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

      <!-- ID Verification -->
      <div class="settings-section" id="id-verification">
        <h3 class="section-label">{{ $t('id_docs.section_title') }}</h3>

        <div v-if="!hasId" class="id-warning">
          <MaskanIcon name="shield" size="22px" />
          <span>{{ $t('id_docs.required_warning') }}</span>
        </div>

        <div class="setting-card" role="button" tabindex="0" @click="showIdModal = true" @keydown.enter.prevent="showIdModal = true" id="id-docs-btn">
          <span class="setting-card-label">
            <MaskanIcon name="account" size="24px" />
            {{ hasId ? $t('id_docs.manage') : $t('id_docs.add') }}
          </span>
          <span class="id-status" :class="hasId ? 'ok' : 'missing'">
            {{ hasId ? $t('id_docs.status_done') : $t('id_docs.status_missing') }}
          </span>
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

          <!-- Phone -->
          <div class="info-row">
            <label class="form-label">{{ $t('auth.phone') }}</label>
            <div v-if="!editingPhone" class="info-value-row">
              <span class="info-value" dir="ltr">+962{{ user.phone || '—' }}</span>
              <button v-if="user.email" type="button" class="btn-link" @click="startEditPhone">
                {{ $t('common.edit') }}
              </button>
              <span v-else class="info-hint">{{ $t('account_actions.email_change_requires_phone') }}</span>
            </div>
            <div v-else class="info-edit-stack">
              <p class="info-helper">{{ $t('account_actions.change_phone_otp_intro') }}</p>
              <input
                v-model="newPhone"
                type="tel"
                class="form-input"
                dir="ltr"
                placeholder="7XXXXXXXX"
                maxlength="9"
              />
              <div class="info-edit-actions">
                <button type="button" class="btn btn-ghost" @click="cancelEditPhone">{{ $t('common.cancel') }}</button>
                <button
                  type="button"
                  class="btn btn-primary"
                  :disabled="!isNewPhoneValid || actionLoading"
                  @click="startPhoneChangeOtp"
                >
                  {{ actionLoading ? $t('common.saving') : $t('common.save') }}
                </button>
              </div>
            </div>
          </div>

          <!-- Email -->
          <div class="info-row">
            <label class="form-label">{{ $t('auth.email') }}</label>
            <div v-if="user.email && !editingEmail" class="info-value-row">
              <span class="info-value" dir="ltr">{{ user.email }}</span>
              <button type="button" class="btn-link" @click="startEditEmail">
                {{ $t('common.edit') }}
              </button>
            </div>
            <div v-else class="info-edit-stack">
              <p v-if="!user.email" class="info-helper">{{ $t('account_page.add_email_prompt') }}</p>
              <p v-else class="info-helper">{{ $t('account_actions.change_email_otp_intro') }}</p>
              <input
                v-model="newEmail"
                type="email"
                class="form-input"
                dir="ltr"
                placeholder="example@mail.com"
              />
              <div class="info-edit-actions">
                <button v-if="editingEmail" type="button" class="btn btn-ghost" @click="cancelEditEmail">{{ $t('common.cancel') }}</button>
                <button
                  type="button"
                  class="btn btn-primary"
                  :disabled="!isNewEmailValid || actionLoading"
                  @click="startEmailChangeOtp"
                >
                  {{ actionLoading ? $t('common.saving') : $t('common.save') }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Change Password Modal -->
    <Teleport to="body">
      <div v-if="showChangePassword" class="modal-overlay" @click.self="closeChangePassword">
        <div class="modal-content">
          <button class="modal-close" @click="closeChangePassword">✕</button>
          <h2 class="modal-title">{{ $t('account_page.change_password') }}</h2>

          <p class="info-helper">{{ $t('account_actions.change_password_otp_intro') }}</p>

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

          <div v-if="pwError" class="status-message error">{{ pwError }}</div>

          <button
            class="btn btn-primary btn-block"
            :disabled="!isPwFormValid || actionLoading"
            @click="startPasswordChangeOtp"
          >
            {{ actionLoading ? $t('common.saving') : $t('common.confirm') }}
          </button>
        </div>
      </div>
    </Teleport>

    <!-- ID Verification Modal -->
    <IdVerificationModal v-model="showIdModal" @verified="onIdVerified" />

    <!-- OTP Modal (shared for password / phone / email change) -->
    <OtpModal
      v-model="otpOpen"
      :identifier="otpIdentifier"
      :channel="otpChannel"
      :purpose="otpPurpose"
      :title="otpTitle"
      :dismissible="!actionLoading"
      @verified="onOtpVerified"
      @cancel="onOtpCancelled"
    />
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  layout: 'default',
  middleware: 'auth',
})

const { locale, setLocale, t } = useI18n()
const route = useRoute()
const { theme, setTheme } = useTheme()
const {
  user: authUser,
  isLoading,
  loadStoredSession,
  updateProfile,
  logout,
  requestOtp,
  changePasswordWithOtp,
  changePhoneWithOtp,
  changeEmailWithOtp,
} = useAuth()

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
const avatarInput = ref<HTMLInputElement>()
const isUploadingAvatar = ref(false)
const showAccountInfo = ref(false)
const showChangePassword = ref(false)
const newEmail = ref('')
const newPhone = ref('')
const editingPhone = ref(false)
const editingEmail = ref(false)
const pwForm = reactive({ current: '', newPw: '', confirm: '' })
const pwError = ref('')
const statusMessage = ref('')
const statusIsError = ref(false)
const actionLoading = ref(false)

const otpOpen = ref(false)
const otpChannel = ref<'phone' | 'email'>('phone')
const otpIdentifier = ref('')
const otpPurpose = ref<'password_change' | 'phone_change' | 'email_change'>('password_change')
const pendingAction = ref<'password' | 'phone' | 'email' | null>(null)

const otpTitle = computed(() => {
  if (otpPurpose.value === 'password_change') return t('account_page.change_password')
  if (otpPurpose.value === 'phone_change') return t('account_actions.change_phone_success')
  return t('account_actions.change_email_success')
})

const isNewPhoneValid = computed(() => /^[0-9]{9}$/.test(newPhone.value))
const isNewEmailValid = computed(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail.value))
const isPwFormValid = computed(() =>
  pwForm.current.length >= 8 &&
  pwForm.newPw.length >= 8 &&
  pwForm.newPw === pwForm.confirm &&
  /[a-z]/.test(pwForm.newPw) &&
  /[A-Z]/.test(pwForm.newPw) &&
  /\d/.test(pwForm.newPw) &&
  /[^A-Za-z0-9]/.test(pwForm.newPw),
)

onMounted(async () => {
  const profile = await loadStoredSession()
  syncUser(profile)
  if (route.query.verify === 'id') showIdModal.value = true
})

function onIdVerified() {
  showStatus(t('id_docs.saved'), false)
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
  const result = await updateProfile({
    firstName: firstName || user.name,
    lastName: rest.join(' '),
  })
  showStatus(result.success ? t('account_page.profile_saved') : t('account_page.profile_error'), !result.success)
}

function startEditPhone() {
  if (!user.email) {
    showStatus(t('account_actions.phone_change_requires_email'), true)
    return
  }
  newPhone.value = user.phone || ''
  editingPhone.value = true
}

function cancelEditPhone() {
  editingPhone.value = false
  newPhone.value = user.phone || ''
}

function startEditEmail() {
  newEmail.value = user.email || ''
  editingEmail.value = true
}

function cancelEditEmail() {
  editingEmail.value = false
  newEmail.value = user.email || ''
}

function closeChangePassword() {
  if (actionLoading.value) return
  showChangePassword.value = false
  pwForm.current = ''
  pwForm.newPw = ''
  pwForm.confirm = ''
  pwError.value = ''
}

async function startPasswordChangeOtp() {
  if (!isPwFormValid.value || actionLoading.value) return
  pwError.value = ''
  const target = user.phone ? `+962${user.phone}` : user.email
  if (!target) {
    pwError.value = t('account_actions.email_change_requires_phone')
    return
  }
  const channel: 'phone' | 'email' = user.phone ? 'phone' : 'email'

  actionLoading.value = true
  const result = await requestOtp(target, channel, 'password_change')
  actionLoading.value = false
  if (!result.success) {
    pwError.value = result.error || t('otp.send_failed')
    return
  }

  otpChannel.value = channel
  otpIdentifier.value = target
  otpPurpose.value = 'password_change'
  pendingAction.value = 'password'
  otpOpen.value = true
}

async function startPhoneChangeOtp() {
  if (!isNewPhoneValid.value || !user.email || actionLoading.value) return
  actionLoading.value = true
  const result = await requestOtp(user.email, 'email', 'phone_change')
  actionLoading.value = false
  if (!result.success) {
    showStatus(result.error || t('otp.send_failed'), true)
    return
  }
  otpChannel.value = 'email'
  otpIdentifier.value = user.email
  otpPurpose.value = 'phone_change'
  pendingAction.value = 'phone'
  otpOpen.value = true
}

async function startEmailChangeOtp() {
  if (!isNewEmailValid.value || !user.phone || actionLoading.value) return
  const target = `+962${user.phone}`
  actionLoading.value = true
  const result = await requestOtp(target, 'phone', 'email_change')
  actionLoading.value = false
  if (!result.success) {
    showStatus(result.error || t('otp.send_failed'), true)
    return
  }
  otpChannel.value = 'phone'
  otpIdentifier.value = target
  otpPurpose.value = 'email_change'
  pendingAction.value = 'email'
  otpOpen.value = true
}

async function onOtpVerified(payload: { code: string }) {
  otpOpen.value = false
  actionLoading.value = true

  if (pendingAction.value === 'password') {
    const result = await changePasswordWithOtp({
      currentPassword: pwForm.current,
      newPassword: pwForm.newPw,
      code: payload.code,
    })
    actionLoading.value = false
    if (result.success) {
      showStatus(t('account_actions.change_password_success'), false)
      closeChangePassword()
    } else {
      pwError.value = result.error || t('account_page.profile_error')
    }
  } else if (pendingAction.value === 'phone') {
    const result = await changePhoneWithOtp({ newPhone: newPhone.value, code: payload.code })
    actionLoading.value = false
    if (result.success) {
      showStatus(t('account_actions.change_phone_success'), false)
      editingPhone.value = false
      syncUser()
    } else {
      showStatus(result.error || t('account_page.profile_error'), true)
    }
  } else if (pendingAction.value === 'email') {
    const result = await changeEmailWithOtp({ newEmail: newEmail.value, code: payload.code })
    actionLoading.value = false
    if (result.success) {
      showStatus(t('account_actions.change_email_success'), false)
      editingEmail.value = false
      syncUser()
    } else {
      showStatus(result.error || t('account_page.profile_error'), true)
    }
  } else {
    actionLoading.value = false
  }

  pendingAction.value = null
}

function onOtpCancelled() {
  otpOpen.value = false
  actionLoading.value = false
  pendingAction.value = null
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

.profile-badges { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--space-xs); }
.profile-role-badge,
.profile-verification-badge { display: inline-flex; align-items: center; gap: 4px; padding: 0.3rem 0.65rem; border-radius: var(--radius-full); font-size: var(--fs-xs); font-weight: 800; }
.profile-role-badge { color: var(--color-primary); background: var(--color-bg); }
.profile-verification-badge.is-verified { color: var(--color-success); background: rgba(16,185,129,0.12); }
.profile-verification-badge.is-missing { color: var(--color-warning); background: rgba(245,158,11,0.12); }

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

.info-value-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  padding: 0.75rem 1rem;
  background: var(--color-bg);
  border-radius: var(--radius-sm);
}

.info-edit-stack {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.info-helper {
  font-size: var(--fs-xs);
  color: var(--color-text-tertiary);
  margin: 0;
}

.info-edit-actions {
  display: flex;
  gap: var(--space-sm);
  justify-content: flex-end;
}

.info-hint {
  font-size: var(--fs-xs);
  color: var(--color-text-tertiary);
}

.btn-link {
  background: transparent;
  border: none;
  color: var(--color-cta);
  font-weight: 600;
  cursor: pointer;
  font-size: var(--fs-sm);
  padding: 0;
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

.id-status {
  font-size: var(--fs-xs);
  font-weight: 700;
  padding: 0.2rem 0.6rem;
  border-radius: var(--radius-full);
}

.id-status.ok {
  background: rgba(16, 185, 129, 0.12);
  color: var(--color-success);
}

.id-status.missing {
  background: rgba(245, 158, 11, 0.12);
  color: var(--color-warning);
}
</style>
