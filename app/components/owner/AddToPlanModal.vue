<template>
  <Teleport to="body">
    <div v-if="modelValue" class="modal-overlay" @click.self="close" @keydown.esc="close">
      <section class="modal-content add-plan-dialog" role="dialog" aria-modal="true" aria-labelledby="add-plan-title">
        <button
          ref="closeButton"
          type="button"
          class="modal-close"
          :aria-label="$t('common.close')"
          :disabled="saving"
          @click="close"
        >
          ✕
        </button>
        <h2 id="add-plan-title">{{ $t('owner.plan_add.title') }}</h2>

        <!-- Step 1: choose the source -->
        <div v-if="step === 'choose'" class="choice-grid">
          <button type="button" class="choice-card" @click="chooseListing">
            <MaskanIcon name="building" size="34px" />
            <strong>{{ $t('owner.plan_add.from_listing') }}</strong>
            <span>{{ $t('owner.plan_add.from_listing_desc') }}</span>
          </button>
          <button type="button" class="choice-card" @click="step = 'external'">
            <MaskanIcon name="addHome" size="34px" />
            <strong>{{ $t('owner.plan_add.external') }}</strong>
            <span>{{ $t('owner.plan_add.external_desc') }}</span>
          </button>
        </div>

        <!-- Step 2: off-Maskan property -->
        <form v-else-if="step === 'external'" class="external-form" @submit.prevent="submit(false)">
          <div class="photo-field">
            <button type="button" class="photo-picker" @click="photoInput?.click()">
              <img v-if="photoPreview" class="photo-preview" :src="photoPreview" alt="" />
              <template v-else>
                <MaskanIcon name="image" size="30px" />
                <span>{{ $t('owner.plan_add.photo') }}</span>
              </template>
            </button>
            <input ref="photoInput" class="hidden-input" type="file" accept="image/*" @change="pickPhoto" />
          </div>

          <div class="form-group">
            <label class="form-label" for="ext-title">{{ $t('owner.plan_add.property_name') }}</label>
            <input id="ext-title" v-model="form.title" class="form-input" maxlength="100" required />
          </div>
          <div class="form-group">
            <span class="form-label">{{ $t('owner.property_form.category') }}</span>
            <div class="segmented">
              <button
                v-for="option in categories"
                :key="option"
                type="button"
                :class="{ active: form.category === option }"
                @click="form.category = option"
              >
                {{ $t(`categories.${option}`) }}
              </button>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="ext-city">{{ $t('owner.property_form.city') }}</label>
              <input id="ext-city" v-model="form.city" class="form-input" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ext-address">{{ $t('owner.plan_add.address') }}</label>
              <input id="ext-address" v-model="form.addressText" class="form-input" maxlength="300" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="ext-rent">{{ $t('owner.plan_add.rent_amount') }}</label>
              <LatinNumberInput id="ext-rent" v-model="form.rentAmount" class="form-input" />
            </div>
            <div class="form-group">
              <span class="form-label">{{ $t('owner.plan_add.rent_period') }}</span>
              <div class="segmented">
                <button
                  v-for="period in rentPeriods"
                  :key="period"
                  type="button"
                  :class="{ active: form.rentPeriod === period }"
                  @click="form.rentPeriod = period"
                >
                  {{ $t(`owner.rental.${period}`) }}
                </button>
              </div>
            </div>
          </div>

          <label class="rented-toggle">
            <input v-model="form.isRented" type="checkbox" />
            <span>{{ $t('owner.plan_add.is_rented') }}</span>
          </label>

          <div v-if="form.isRented" class="form-row">
            <div class="form-group">
              <label class="form-label" for="ext-phone">{{ $t('owner.plan_add.tenant_phone') }}</label>
              <div class="phone-input" dir="ltr">
                <span>+962</span>
                <input
                  id="ext-phone"
                  v-model="form.tenantPhone"
                  class="form-input"
                  inputmode="numeric"
                  maxlength="10"
                  placeholder="7XXXXXXXX"
                  required
                />
              </div>
              <small class="field-hint">{{ $t('owner.plan_add.tenant_phone_hint') }}</small>
            </div>
            <div class="form-group">
              <label class="form-label" for="ext-start">{{ $t('owner.plan_add.rent_start') }}</label>
              <input id="ext-start" v-model="form.rentStartDate" class="form-input" type="date" />
            </div>
          </div>

          <p v-if="error" class="state-message error" role="alert">{{ error }}</p>

          <div class="dialog-actions">
            <button type="button" class="btn btn-ghost" :disabled="saving" @click="close">
              {{ $t('common.cancel') }}
            </button>
            <button
              v-if="!form.isRented"
              type="button"
              class="btn btn-secondary"
              :disabled="saving"
              @click="submit(true)"
            >
              {{ $t('owner.plan_add.add_as_listing') }}
            </button>
            <button type="submit" class="btn btn-primary" :disabled="saving">
              {{ saving ? $t('common.loading') : $t('owner.plan_add.done') }}
            </button>
          </div>
        </form>

        <!-- Step 3: result -->
        <div v-else class="result">
          <MaskanIcon name="check" size="42px" />
          <p class="result-title">{{ $t('owner.plan_add.added') }}</p>
          <p v-if="result?.property.tenantStatus === 'pending'">{{ $t('owner.plan_add.confirmation_sent') }}</p>
          <template v-else-if="result?.property.tenantStatus === 'invited'">
            <p>{{ $t('owner.plan_add.tenant_not_registered') }}</p>
            <WhatsAppInviteButton :tenant-phone="result.property.tenantPhone" :property-title="result.property.title" />
          </template>
          <p v-if="result?.listing?.published" class="result-success">
            {{ $t('owner.listings.published_until', { date: formatDate(result.listing.expiresAt!) }) }}
          </p>
          <p v-else-if="result?.listing && !result.listing.published" class="state-message error">
            {{ result.listing.error }}
          </p>
          <button type="button" class="btn btn-primary" @click="close">{{ $t('common.close') }}</button>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
const props = defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  fromListing: []
  added: []
}>()

interface AddResult {
  property: { title: string; tenantPhone: string | null; tenantStatus: string }
  listing: { published: boolean; expiresAt?: string; error?: string } | null
}

const { t } = useI18n()
const { getAuthHeaders, user } = useAuth()
const { uploadPropertyImages } = useStorageUpload()
const { formatDate } = useUtils()

const categories = ['residential', 'student', 'tourist'] as const
const rentPeriods = ['daily', 'weekly', 'monthly'] as const

const step = ref<'choose' | 'external' | 'done'>('choose')
const photoInput = ref<HTMLInputElement>()
const closeButton = ref<HTMLButtonElement>()
const photoFile = ref<File | null>(null)
const photoPreview = ref('')
const saving = ref(false)
const error = ref('')
const result = ref<AddResult | null>(null)
const form = reactive(emptyForm())

watch(
  () => props.modelValue,
  (open) => {
    if (!open) return
    step.value = 'choose'
    Object.assign(form, emptyForm())
    photoFile.value = null
    photoPreview.value = ''
    error.value = ''
    result.value = null
    // Move focus into the dialog so keyboard users can operate it and press Escape.
    nextTick(() => closeButton.value?.focus())
  },
)

function emptyForm() {
  return {
    title: '',
    category: 'residential' as (typeof categories)[number],
    city: '',
    addressText: '',
    rentAmount: '',
    rentPeriod: 'monthly' as (typeof rentPeriods)[number],
    isRented: false,
    tenantPhone: '',
    rentStartDate: '',
  }
}

function close() {
  if (saving.value) return
  emit('update:modelValue', false)
}

function chooseListing() {
  emit('update:modelValue', false)
  emit('fromListing')
}

function pickPhoto(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file || !file.type.startsWith('image/')) return
  photoFile.value = file
  const reader = new FileReader()
  reader.onload = () => (photoPreview.value = reader.result as string)
  reader.readAsDataURL(file)
}

async function submit(publishAsListing: boolean) {
  error.value = ''
  if (publishAsListing && !form.rentAmount) {
    error.value = t('owner.plan_add.rent_required_for_listing')
    return
  }
  saving.value = true
  try {
    let photoUrl = ''
    if (photoFile.value && user.value?.id) {
      const [upload] = await uploadPropertyImages([photoFile.value], user.value.id)
      if (!upload?.success) {
        error.value = upload?.error || t('owner.property_form.image_upload_failed')
        return
      }
      photoUrl = upload.url || ''
    }

    const response = await $fetch<any>('/api/owner/external-properties', {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: {
        title: form.title,
        category: form.category,
        city: form.city,
        addressText: form.addressText,
        photoUrl,
        rentAmount: form.rentAmount || null,
        rentPeriod: form.rentAmount ? form.rentPeriod : null,
        rentStartDate: form.isRented && form.rentStartDate ? form.rentStartDate : null,
        tenantPhone: form.isRented ? form.tenantPhone : null,
        publishAsListing,
      },
    })
    if (!response.success) {
      const details = Object.values(response.error?.details || {}).flat()
      error.value = (details[0] as string) || response.error?.message || t('owner.plan_add.failed')
      return
    }
    result.value = response.data
    step.value = 'done'
    emit('added')
  } catch (requestError: any) {
    error.value = requestError?.data?.error?.message || t('owner.plan_add.failed')
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.add-plan-dialog {
  max-width: 620px;
  max-height: calc(100vh - 2 * var(--space-lg));
  overflow-y: auto;
}
.add-plan-dialog h2 {
  margin-bottom: var(--space-lg);
  font-size: var(--fs-xl);
  text-align: center;
}
.choice-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-md);
}
.choice-card {
  display: grid;
  justify-items: center;
  gap: var(--space-sm);
  padding: var(--space-xl) var(--space-md);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-bg);
  color: var(--color-text-primary);
  text-align: center;
  cursor: pointer;
  transition:
    border-color var(--transition-fast),
    transform var(--transition-fast);
}
.choice-card:hover,
.choice-card:focus-visible {
  border-color: var(--color-cta);
  transform: translateY(-2px);
}
.choice-card strong {
  font-size: var(--fs-md);
}
.choice-card span {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: 1.6;
}
.external-form {
  display: grid;
  gap: var(--space-md);
}
.form-group {
  margin: 0;
}
.form-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-md);
}
.photo-picker {
  width: 100%;
  min-height: 140px;
  display: grid;
  place-items: center;
  gap: var(--space-xs);
  overflow: hidden;
  border: 2px dashed var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg);
  color: var(--color-text-secondary);
  cursor: pointer;
}
.photo-preview {
  width: 100%;
  height: 180px;
  object-fit: cover;
}
.hidden-input {
  display: none;
}
.segmented {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
}
.segmented button {
  padding: 0.5rem 0.85rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  background: var(--color-bg);
  color: var(--color-text-secondary);
  font-weight: 800;
  font-size: var(--fs-sm);
}
.segmented button.active {
  background: var(--color-primary);
  color: var(--color-text-inverse);
}
.rented-toggle {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  font-weight: 700;
  cursor: pointer;
}
.phone-input {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}
.phone-input span {
  color: var(--color-text-secondary);
  font-weight: 700;
}
.field-hint {
  display: block;
  margin-top: 4px;
  color: var(--color-text-tertiary);
  font-size: var(--fs-xs);
  line-height: 1.6;
}
.dialog-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--space-sm);
}
.state-message {
  margin: 0;
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-md);
  font-weight: 700;
}
.state-message.error {
  color: var(--color-error);
  background: rgba(239, 68, 68, 0.12);
}
.result {
  display: grid;
  justify-items: center;
  gap: var(--space-sm);
  text-align: center;
}
.result p {
  margin: 0;
  color: var(--color-text-secondary);
  line-height: 1.7;
}
.result-title {
  color: var(--color-text-primary) !important;
  font-size: var(--fs-lg);
  font-weight: 800;
}
.result-success {
  color: var(--color-success) !important;
  font-weight: 700;
}
@media (max-width: 560px) {
  .choice-grid,
  .form-row {
    grid-template-columns: 1fr;
  }
}
</style>
