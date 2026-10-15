<template>
  <div class="add-property-page">
    <div class="container-md">
      <header class="page-head">
        <NuxtLink :to="localePath('/owner/listings')" class="back-link">
          {{ locale === 'ar' ? '→' : '←' }} {{ $t('owner.listings.title') }}
        </NuxtLink>
        <h1>{{ $t('owner.listings.edit_title') }}</h1>
        <p>{{ $t('owner.listings.edit_subtitle') }}</p>
      </header>

      <div v-if="isLoading" class="form-panel">{{ $t('common.loading') }}</div>
      <div v-else-if="loadError" class="state-message error" role="alert">{{ loadError }}</div>

      <form v-else class="property-form" @submit.prevent="save">
        <section class="form-panel">
          <h2>{{ $t('owner.property_form.images') }}</h2>
          <div class="image-preview-row editable-images">
            <figure v-for="(image, index) in images" :key="image">
              <img :src="image" alt="" />
              <button
                type="button"
                class="remove-image"
                :aria-label="$t('owner.listings.remove_image')"
                @click="images.splice(index, 1)"
              >
                ✕
              </button>
            </figure>
            <figure v-for="(preview, index) in newImagePreviews" :key="`new-${index}`" class="is-new">
              <img v-if="preview" :src="preview" alt="" />
              <button
                type="button"
                class="remove-image"
                :aria-label="$t('owner.listings.remove_image')"
                @click="removeNewImage(index)"
              >
                ✕
              </button>
            </figure>
          </div>
          <button
            type="button"
            class="image-picker add-images"
            :disabled="images.length + newImageFiles.length >= 6"
            @click="imageInput?.click()"
          >
            <MaskanIcon name="image" size="28px" />
            <strong>{{ $t('owner.listings.add_images') }}</strong>
          </button>
          <input ref="imageInput" class="hidden-input" type="file" accept="image/*" multiple @change="addImages" />
        </section>

        <section class="form-panel">
          <h2>{{ $t('owner.listings.main_details') }}</h2>
          <div class="form-group">
            <label class="form-label" for="edit-name">{{ $t('owner.property_form.card_name') }}</label>
            <input id="edit-name" v-model="form.name" class="form-input" maxlength="100" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="edit-description">{{ $t('owner.property_form.description') }}</label>
            <textarea id="edit-description" v-model="form.description" class="form-input textarea" required />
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
              <label class="form-label" for="edit-city">{{ $t('owner.property_form.city') }}</label>
              <input id="edit-city" v-model="form.city" class="form-input" />
            </div>
            <div class="form-group">
              <label class="form-label" for="edit-phone">{{ $t('owner.property_form.contact_phone') }}</label>
              <input
                id="edit-phone"
                v-model="form.contactPhone"
                class="form-input"
                dir="ltr"
                inputmode="tel"
                required
              />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="edit-address">{{ $t('owner.property_form.manual_location') }}</label>
            <input id="edit-address" v-model="form.addressText" class="form-input" />
          </div>
        </section>

        <section class="form-panel">
          <h2>{{ $t('owner.listings.units_prices') }}</h2>
          <div class="units-editor">
            <article v-for="unit in units" :key="unit.id" class="unit-editor">
              <header>
                <strong>{{ unitTitle(unit) }}</strong>
                <select
                  v-model="unit.status"
                  class="form-input unit-status"
                  :aria-label="$t('owner.listings.unit_status')"
                >
                  <option v-for="status in unitStatuses" :key="status" :value="status">
                    {{ $t(`owner.property_detail.status_${status}`) }}
                  </option>
                </select>
              </header>
              <div class="rent-types">
                <label v-for="type in rentalTypes" :key="type" class="check-chip">
                  <input v-model="unit.rentalTypes" type="checkbox" :value="type" />
                  <span>{{ $t(`owner.rental.${type}`) }}</span>
                </label>
              </div>
              <div class="price-grid">
                <div
                  v-for="type in rentalTypes.filter((item) => unit.rentalTypes.includes(item))"
                  :key="type"
                  class="form-group"
                >
                  <label class="form-label" :for="`price-${unit.id}-${type}`">
                    {{ $t('owner.property_form.price_for', { type: $t(`owner.rental.${type}`) }) }}
                  </label>
                  <LatinNumberInput :id="`price-${unit.id}-${type}`" v-model="unit.prices[type]" class="form-input" />
                </div>
              </div>
            </article>
          </div>
        </section>

        <div v-if="apiError" class="state-message error" role="alert">{{ apiError }}</div>
        <div v-if="successMessage" class="state-message success" role="status">{{ successMessage }}</div>

        <button class="btn btn-primary btn-block btn-lg" type="submit" :disabled="isSaving">
          {{ isSaving ? $t('owner.property_form.saving') : $t('owner.listings.save_changes') }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'owner', middleware: 'owner' })

type RentalType = 'daily' | 'weekly' | 'monthly' | 'yearly'
interface EditableUnit {
  id: string
  unitNumber: string | null
  floor: string | number
  status: string
  rentalTypes: RentalType[]
  prices: Record<RentalType, string>
}

const route = useRoute()
const localePath = useLocalePath()
const { t, locale } = useI18n()
const { getAuthHeaders, user: authUser, loadStoredSession } = useAuth()
const { uploadPropertyImages } = useStorageUpload()

useHead({ title: () => `${t('owner.listings.edit_title')} — ${t('app.name')}` })

const categories = ['tourist', 'student', 'residential'] as const
const rentalTypes: RentalType[] = ['daily', 'weekly', 'monthly', 'yearly']
const unitStatuses = ['available', 'occupied', 'maintenance']

const form = reactive({
  name: '',
  description: '',
  category: 'residential',
  city: '',
  addressText: '',
  contactPhone: '',
})
const images = ref<string[]>([])
const units = ref<EditableUnit[]>([])
const imageInput = ref<HTMLInputElement>()
const newImageFiles = ref<File[]>([])
const newImagePreviews = ref<string[]>([])
const isLoading = ref(true)
const isSaving = ref(false)
const loadError = ref('')
const apiError = ref('')
const successMessage = ref('')

onMounted(async () => {
  if (!authUser.value) await loadStoredSession()
  await load()
})

async function load() {
  isLoading.value = true
  try {
    const response = await $fetch<any>(`/api/owner/properties/${route.params.id}`, { headers: await getAuthHeaders() })
    if (!response.success) {
      loadError.value = response.error?.message || t('owner.property_detail.load_failed')
      return
    }
    const property = response.data.property
    Object.assign(form, {
      name: property.name || '',
      description: property.description || '',
      category: property.category || 'residential',
      city: property.city || '',
      addressText: property.address || '',
      contactPhone: property.contactPhone || '',
    })
    images.value = [...property.images]
    units.value = property.units.map((unit: any) => ({
      id: unit.id,
      unitNumber: unit.unitNumber,
      floor: unit.floor,
      status: unit.status,
      rentalTypes: [...unit.rentalTypes],
      prices: Object.fromEntries(rentalTypes.map((type) => [type, unit.prices[type] ? String(unit.prices[type]) : ''])),
    }))
  } catch (error: any) {
    loadError.value = error?.data?.error?.message || t('owner.property_detail.load_failed')
  } finally {
    isLoading.value = false
  }
}

function unitTitle(unit: EditableUnit) {
  return unit.unitNumber
    ? t('owner.property_detail.unit_name', { number: unit.unitNumber })
    : t('owner.property_detail.unit_without_number')
}

function addImages(event: Event) {
  const files = Array.from((event.target as HTMLInputElement).files || []).filter((file) =>
    file.type.startsWith('image/'),
  )
  const room = Math.max(0, 6 - images.value.length - newImageFiles.value.length)
  files.slice(0, room).forEach((file) => {
    // Keep previews index-aligned with files so a removal drops the right pair.
    const index = newImageFiles.value.push(file) - 1
    newImagePreviews.value.push('')
    const reader = new FileReader()
    reader.onload = () => (newImagePreviews.value[index] = reader.result as string)
    reader.readAsDataURL(file)
  })
}

function removeNewImage(index: number) {
  newImageFiles.value.splice(index, 1)
  newImagePreviews.value.splice(index, 1)
}

async function save() {
  apiError.value = ''
  successMessage.value = ''
  isSaving.value = true
  try {
    let uploaded: string[] = []
    if (newImageFiles.value.length) {
      if (!authUser.value?.id) throw new Error(t('owner.property_form.image_upload_failed'))
      const results = await uploadPropertyImages(newImageFiles.value, authUser.value.id, String(route.params.id))
      const failed = results.find((result) => !result.success)
      if (failed) {
        apiError.value = failed.error || t('owner.property_form.image_upload_failed')
        return
      }
      uploaded = results.map((result) => result.url!).filter(Boolean)
    }

    const response = await $fetch<any>(`/api/owner/properties/${route.params.id}`, {
      method: 'PATCH',
      headers: await getAuthHeaders(),
      body: { ...form, images: [...images.value, ...uploaded], units: units.value },
    })
    if (!response.success) {
      const details = Object.values(response.error?.details || {}).flat()
      apiError.value = (details[0] as string) || response.error?.message || t('owner.listings.save_failed')
      return
    }
    images.value = [...images.value, ...uploaded]
    newImageFiles.value = []
    newImagePreviews.value = []
    successMessage.value = t('owner.listings.saved')
  } catch (error: any) {
    apiError.value = error?.data?.error?.message || error?.message || t('owner.listings.save_failed')
  } finally {
    isSaving.value = false
  }
}
</script>

<style scoped>
.page-head {
  margin-bottom: var(--space-xl);
}
.page-head h1 {
  font-size: var(--fs-2xl);
  margin: var(--space-xs) 0;
}
.page-head p {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}
.back-link {
  color: var(--color-cta);
  font-size: var(--fs-sm);
  font-weight: 800;
}
.editable-images {
  margin-top: 0;
  margin-bottom: var(--space-md);
}
.editable-images figure {
  position: relative;
  margin: 0;
}
.editable-images figure.is-new img {
  outline: 2px dashed var(--color-cta);
}
.remove-image {
  position: absolute;
  top: 6px;
  inset-inline-end: 6px;
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: rgba(7, 18, 33, 0.72);
  color: #fff;
}
.add-images {
  width: 100%;
  min-height: 90px;
  cursor: pointer;
}
.add-images:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.units-editor {
  display: grid;
  gap: var(--space-md);
}
.unit-editor {
  display: grid;
  gap: var(--space-sm);
  padding: var(--space-md);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  background: var(--color-bg);
}
.unit-editor header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
}
.unit-status {
  width: auto;
  min-width: 140px;
}
</style>

<style scoped src="../../../../assets/css/owner-form.css"></style>
