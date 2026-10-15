<template>
  <div class="add-property-page">
    <div class="container-md">
      <header class="page-head">
        <p class="owner-kicker">{{ $t('owner.property_form.kicker') }}</p>
        <h1>{{ $t('owner.property_form.title') }}</h1>
        <p>{{ $t('owner.property_form.subtitle') }}</p>
      </header>

      <ListingQuotaCard :quota="quota" />

      <form class="property-form" @submit.prevent="submitProperty">
        <section class="form-panel">
          <h2>{{ $t('owner.property_form.images') }}</h2>
          <div
            class="image-picker"
            role="button"
            tabindex="0"
            @click="imageInput?.click()"
            @keydown.enter.prevent="imageInput?.click()"
          >
            <MaskanIcon name="image" size="34px" />
            <strong>{{ $t('owner.property_form.choose_images') }}</strong>
            <span>{{ $t('owner.property_form.images_hint') }}</span>
          </div>
          <input ref="imageInput" class="hidden-input" type="file" accept="image/*" multiple @change="handleImages" />
          <div v-if="imagePreviews.length" class="image-preview-row">
            <img v-for="image in imagePreviews" :key="image" :src="image" alt="" />
          </div>
          <p v-if="errors.images" class="form-error">{{ errors.images }}</p>
        </section>

        <section class="form-panel">
          <h2>{{ $t('owner.property_form.details') }}</h2>
          <div class="form-group">
            <label class="form-label" for="property-name">{{ $t('owner.property_form.card_name') }}</label>
            <input id="property-name" v-model="form.name" class="form-input" maxlength="100" required />
            <span class="hint">{{ form.name.length }}/100</span>
          </div>

          <div class="form-group">
            <label class="form-label" for="property-description">{{ $t('owner.property_form.description') }}</label>
            <textarea
              id="property-description"
              v-model="form.description"
              class="form-input textarea"
              rows="5"
              required
            ></textarea>
          </div>

          <div class="form-group">
            <label class="form-label">{{ $t('owner.property_form.category') }}</label>
            <div class="segmented">
              <button
                v-for="option in categories"
                :key="option.value"
                type="button"
                :class="{ active: form.category === option.value }"
                @click="form.category = option.value"
              >
                {{ $t(option.label) }}
              </button>
            </div>
          </div>
        </section>

        <section class="form-panel">
          <h2>{{ $t('owner.property_form.units_floors') }}</h2>
          <div class="toggle-group compact-toggle">
            <button
              type="button"
              class="toggle-btn"
              :class="{ active: form.unitMode === 'single' }"
              @click="form.unitMode = 'single'"
            >
              {{ $t('owner.property_form.single_unit') }}
            </button>
            <button
              type="button"
              class="toggle-btn"
              :class="{ active: form.unitMode === 'multiple' }"
              @click="form.unitMode = 'multiple'"
            >
              {{ $t('owner.property_form.multiple_units') }}
            </button>
          </div>

          <div v-if="form.unitMode === 'single'" class="form-row">
            <div class="form-group">
              <label class="form-label" for="single-floor-label">{{ $t('owner.property_form.floor_label') }}</label>
              <input
                id="single-floor-label"
                v-model="form.singleFloorLabel"
                class="form-input"
                :placeholder="$t('owner.property_form.ground')"
              />
            </div>
            <div class="form-group">
              <label class="form-label" for="single-floor-number">{{ $t('owner.property_form.floor_number') }}</label>
              <input
                id="single-floor-number"
                v-model.number="form.singleFloorNumber"
                class="form-input"
                type="number"
                min="0"
              />
            </div>
          </div>

          <div v-else class="floors-list">
            <div v-for="(floor, index) in form.floors" :key="index" class="floor-row">
              <input
                v-model.number="floor.floorNumber"
                class="form-input"
                type="number"
                min="0"
                :placeholder="$t('owner.property_form.floor_number')"
              />
              <input
                v-model="floor.floorLabel"
                class="form-input"
                :placeholder="$t('owner.property_form.floor_name')"
              />
              <input
                v-model.number="floor.unitCount"
                class="form-input"
                type="number"
                min="1"
                :placeholder="$t('owner.property_form.unit_count')"
              />
            </div>
            <button type="button" class="btn btn-secondary btn-block" @click="addFloor">
              + {{ $t('owner.property_form.add_floor') }}
            </button>
          </div>
        </section>

        <section class="form-panel">
          <h2>{{ $t('owner.property_form.location_contact') }}</h2>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="city">{{ $t('owner.property_form.city') }}</label>
              <input id="city" v-model="form.city" class="form-input" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="contact-phone">{{ $t('owner.property_form.contact_phone') }}</label>
              <input
                id="contact-phone"
                v-model="form.contactPhone"
                class="form-input"
                dir="ltr"
                placeholder="7XXXXXXXX"
                required
              />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="address">{{ $t('owner.property_form.manual_location') }}</label>
            <input id="address" v-model="form.addressText" class="form-input" required />
          </div>
          <button type="button" class="btn btn-secondary btn-block" @click="useBrowserLocation">
            <MaskanIcon name="map" size="20px" />
            {{ $t('owner.property_form.map_location') }}
          </button>
          <p v-if="locationMessage" class="hint">{{ locationMessage }}</p>
        </section>

        <section class="form-panel">
          <h2>{{ $t('owner.property_form.rent_price') }}</h2>
          <div class="rent-types">
            <label v-for="option in rentalOptions" :key="option.value" class="check-chip">
              <input v-model="form.rentalTypes" type="checkbox" :value="option.value" />
              <span>{{ $t(option.label) }}</span>
            </label>
          </div>

          <div class="price-grid">
            <div v-for="option in selectedRentalOptions" :key="option.value" class="form-group">
              <label class="form-label">{{ $t('owner.property_form.price_for', { type: $t(option.label) }) }}</label>
              <LatinNumberInput v-model="form.prices[option.value]" class="form-input" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">{{ $t('owner.property_form.bedrooms') }}</label>
              <input v-model.number="form.bedrooms" class="form-input" type="number" min="1" />
            </div>
            <div class="form-group">
              <label class="form-label">{{ $t('owner.property_form.bathrooms') }}</label>
              <input v-model.number="form.bathrooms" class="form-input" type="number" min="1" />
            </div>
            <div class="form-group">
              <label class="form-label">{{ $t('owner.property_form.area') }}</label>
              <input v-model.number="form.areaSqm" class="form-input" type="number" min="1" />
            </div>
          </div>
        </section>

        <div v-if="apiError" class="state-message error">{{ apiError }}</div>
        <div v-if="successMessage" class="state-message success">{{ successMessage }}</div>

        <button class="btn btn-primary btn-block btn-lg" type="submit" :disabled="isSaving || quotaExhausted">
          {{ isSaving ? $t('owner.property_form.saving') : $t('owner.property_form.submit') }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  layout: 'owner',
  middleware: 'owner',
})

const router = useRouter()
const localePath = useLocalePath()
const { t, locale } = useI18n()
const { getAuthHeaders, user: authUser, loadStoredSession } = useAuth()
const { formatDate } = useUtils()
const { uploadPropertyImages } = useStorageUpload()
const { quota, quotaExhausted, loadQuota } = useListingQuota()

onMounted(async () => {
  if (!authUser.value) await loadStoredSession()
  await loadQuota()
})

useHead({ title: () => t('owner.property_form.page_title') })

const imageInput = ref<HTMLInputElement>()
const imagePreviews = ref<string[]>([])
const imageFiles = ref<File[]>([])
const errors = reactive<Record<string, string>>({})
const apiError = ref('')
const successMessage = ref('')
const isSaving = ref(false)
const locationMessage = ref('')

const categories = [
  { value: 'tourist', label: 'categories.tourist' },
  { value: 'student', label: 'categories.student' },
  { value: 'residential', label: 'categories.residential' },
] as const

const rentalOptions = [
  { value: 'daily', label: 'owner.rental.daily' },
  { value: 'weekly', label: 'owner.rental.weekly' },
  { value: 'monthly', label: 'owner.rental.monthly' },
  { value: 'yearly', label: 'owner.rental.yearly' },
] as const

const form = reactive({
  name: '',
  description: '',
  category: 'residential',
  unitMode: 'single',
  singleFloorLabel: t('owner.property_form.ground'),
  singleFloorNumber: 0,
  floors: [{ floorNumber: 0, floorLabel: t('owner.property_form.ground'), unitCount: 2 }],
  city: t('cities.irbid'),
  addressText: '',
  latitude: null as number | null,
  longitude: null as number | null,
  contactPhone: '',
  rentalTypes: ['monthly'] as string[],
  prices: {
    daily: '',
    weekly: '',
    monthly: '',
    yearly: '',
  },
  bedrooms: 1,
  bathrooms: 1,
  areaSqm: null as number | null,
})

const selectedRentalOptions = computed(() => rentalOptions.filter((option) => form.rentalTypes.includes(option.value)))

function addFloor() {
  form.floors.push({
    floorNumber: form.floors.length,
    floorLabel: String(form.floors.length),
    unitCount: 1,
  })
}

watch(locale, () => {
  const groundLabels = ['أرضي', 'Ground']
  const irbidLabels = ['إربد', 'Irbid']
  if (groundLabels.includes(form.singleFloorLabel)) {
    form.singleFloorLabel = t('owner.property_form.ground')
  }
  form.floors.forEach((floor) => {
    if (groundLabels.includes(floor.floorLabel)) {
      floor.floorLabel = t('owner.property_form.ground')
    }
  })
  if (irbidLabels.includes(form.city)) {
    form.city = t('cities.irbid')
  }
})

function handleImages(event: Event) {
  errors.images = ''
  const files = Array.from((event.target as HTMLInputElement).files || [])
  const images = files.filter((file) => file.type.startsWith('image/'))
  const tooLarge = images.find((file) => file.size > 15 * 1024 * 1024)

  if (tooLarge) {
    errors.images = t('owner.property_form.image_too_large')
    return
  }

  imagePreviews.value = []
  imageFiles.value = images.slice(0, 6)
  imageFiles.value.forEach((file) => {
    const reader = new FileReader()
    reader.onload = () => {
      imagePreviews.value.push(reader.result as string)
    }
    reader.readAsDataURL(file)
  })
}

function useBrowserLocation() {
  if (!navigator.geolocation) {
    locationMessage.value = t('owner.property_form.geo_unavailable')
    return
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      form.latitude = position.coords.latitude
      form.longitude = position.coords.longitude
      locationMessage.value = t('owner.property_form.geo_saved')
    },
    () => {
      locationMessage.value = t('owner.property_form.geo_failed')
    },
  )
}

async function submitProperty() {
  apiError.value = ''
  successMessage.value = ''
  isSaving.value = true

  try {
    // Check the monthly quota before uploading images that would be left unused.
    await loadQuota()
    if (quotaExhausted.value) {
      apiError.value = t('owner.listings.quota_exhausted')
      return
    }

    let uploadedUrls: string[] = []
    if (imageFiles.value.length > 0) {
      if (!authUser.value?.id) {
        apiError.value = t('owner.property_form.create_failed')
        return
      }

      const results = await uploadPropertyImages(imageFiles.value, authUser.value.id)
      const failed = results.find((r) => !r.success)
      if (failed) {
        apiError.value = failed.error || t('owner.property_form.image_upload_failed')
        return
      }
      uploadedUrls = results.map((r) => r.url!).filter(Boolean)
    }

    const response = await $fetch<any>('/api/owner/properties', {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: {
        ...form,
        images: uploadedUrls,
      },
    })

    if (!response.success) {
      apiError.value = response.error?.message || t('owner.property_form.create_failed')
      return
    }

    successMessage.value = response.data?.published
      ? t('owner.listings.published_until', { date: formatDate(response.data.expiresAt) })
      : response.message || t('owner.property_form.create_success')
    await router.push(localePath('/owner/listings'))
  } catch (error: any) {
    apiError.value = error?.data?.error?.message || error?.statusMessage || t('owner.property_form.create_failed')
  } finally {
    isSaving.value = false
  }
}
</script>

<style scoped>
.page-head {
  margin-bottom: var(--space-xl);
}

.owner-kicker {
  color: var(--color-cta);
  font-size: var(--fs-sm);
  font-weight: 800;
}

.page-head h1 {
  font-size: var(--fs-2xl);
  margin-bottom: var(--space-xs);
}

.page-head p,
.hint {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}
</style>

<style scoped src="../../../assets/css/owner-form.css"></style>
