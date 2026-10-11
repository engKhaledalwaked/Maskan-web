<template>
  <Teleport to="body">
    <div v-if="modelValue" class="idv-overlay" @click.self="close">
      <div class="idv-modal">
        <button class="idv-close" :disabled="uploading" @click="close">✕</button>
        <h2 class="idv-title">{{ $t('id_docs.modal_title') }}</h2>

        <div class="idv-steps">
          <span class="idv-step" :class="{ active: step === 1, done: !!sides.front.file }">
            <span class="idv-step-num">{{ sides.front.file ? '✓' : '1' }}</span>
            {{ $t('id_docs.front') }}
          </span>
          <span class="idv-step-line"></span>
          <span class="idv-step" :class="{ active: step === 2, done: !!sides.back.file }">
            <span class="idv-step-num">{{ sides.back.file ? '✓' : '2' }}</span>
            {{ $t('id_docs.back') }}
          </span>
        </div>

        <p class="idv-helper">{{ step === 1 ? $t('id_docs.front_hint') : $t('id_docs.back_hint') }}</p>

        <!-- Live camera -->
        <div v-if="cameraActive" class="idv-camera">
          <video ref="videoEl" class="idv-video" autoplay playsinline muted></video>
          <div class="idv-actions">
            <button type="button" class="btn btn-ghost" @click="stopCamera">{{ $t('common.cancel') }}</button>
            <button type="button" class="btn btn-primary" @click="capturePhoto">{{ $t('id_docs.capture') }}</button>
          </div>
        </div>

        <!-- Preview / choices -->
        <template v-else>
          <div v-if="current.preview" class="idv-preview-wrap">
            <img :src="current.preview" class="idv-preview" alt="" />
            <button type="button" class="btn btn-ghost idv-retake" @click="resetCurrent">
              {{ $t('id_docs.retake') }}
            </button>
          </div>
          <div v-else class="idv-choices">
            <button type="button" class="idv-choice" @click="startCamera">
              <MaskanIcon name="image" size="30px" />
              <span>{{ $t('id_docs.use_camera') }}</span>
            </button>
            <button type="button" class="idv-choice" @click="fileInput?.click()">
              <MaskanIcon name="image" size="30px" />
              <span>{{ $t('id_docs.choose_file') }}</span>
            </button>
          </div>
          <input
            ref="fileInput"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            class="idv-hidden"
            @change="onFilePick"
          />
        </template>

        <p v-if="error" class="idv-error">{{ error }}</p>

        <div v-if="!cameraActive" class="idv-footer">
          <button v-if="step === 2" type="button" class="btn btn-ghost" :disabled="uploading" @click="step = 1">
            {{ $t('common.back') }}
          </button>
          <button
            v-if="step === 1"
            type="button"
            class="btn btn-primary"
            :disabled="!sides.front.file"
            @click="step = 2"
          >
            {{ $t('common.next') }}
          </button>
          <button
            v-else
            type="button"
            class="btn btn-primary"
            :disabled="!sides.back.file || uploading"
            @click="confirm"
          >
            {{ uploading ? $t('common.loading') : $t('id_docs.submit') }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
const props = defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [boolean]; verified: [] }>()

const { t } = useI18n()
const { user, updateProfile } = useAuth()
const { uploadImage } = useStorageUpload()

const step = ref<1 | 2>(1)
const sides = reactive({
  front: { file: null as File | null, preview: '' },
  back: { file: null as File | null, preview: '' },
})
const cameraActive = ref(false)
const uploading = ref(false)
const error = ref('')
const videoEl = ref<HTMLVideoElement>()
const fileInput = ref<HTMLInputElement>()
let stream: MediaStream | null = null

const current = computed(() => (step.value === 1 ? sides.front : sides.back))

async function startCamera() {
  error.value = ''
  if (!navigator.mediaDevices?.getUserMedia) {
    error.value = t('id_docs.camera_unavailable')
    return
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
    cameraActive.value = true
    await nextTick()
    if (videoEl.value) videoEl.value.srcObject = stream
  } catch {
    error.value = t('id_docs.camera_denied')
  }
}

function stopCamera() {
  stream?.getTracks().forEach((track) => track.stop())
  stream = null
  cameraActive.value = false
}

function setSide(file: File) {
  const side = current.value
  if (side.preview) URL.revokeObjectURL(side.preview)
  side.file = file
  side.preview = URL.createObjectURL(file)
}

function capturePhoto() {
  const video = videoEl.value
  if (!video || !video.videoWidth) return
  const canvas = document.createElement('canvas')
  canvas.width = video.videoWidth
  canvas.height = video.videoHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.drawImage(video, 0, 0)
  canvas.toBlob(
    (blob) => {
      if (blob) {
        setSide(new File([blob], `id-${step.value === 1 ? 'front' : 'back'}.jpg`, { type: 'image/jpeg' }))
      }
      stopCamera()
    },
    'image/jpeg',
    0.92,
  )
}

function onFilePick(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    error.value = t('id_docs.bad_type')
    return
  }
  if (file.size > 15 * 1024 * 1024) {
    error.value = t('id_docs.too_large')
    return
  }
  error.value = ''
  setSide(file)
  target.value = ''
}

function resetCurrent() {
  const side = current.value
  if (side.preview) URL.revokeObjectURL(side.preview)
  side.file = null
  side.preview = ''
}

async function confirm() {
  if (!sides.front.file || !sides.back.file || !user.value?.id) return
  uploading.value = true
  error.value = ''
  try {
    const userId = user.value.id
    const ts = Date.now()
    const idOpts = { maxDimension: 2000, quality: 0.9 }

    const front = await uploadImage(sides.front.file, {
      bucket: 'id-documents',
      path: `${userId}/id-front-${ts}`,
      upsert: true,
      optimize: idOpts,
    })
    if (!front.success || !front.path) {
      error.value = front.error || t('id_docs.upload_failed')
      return
    }

    const back = await uploadImage(sides.back.file, {
      bucket: 'id-documents',
      path: `${userId}/id-back-${ts}`,
      upsert: true,
      optimize: idOpts,
    })
    if (!back.success || !back.path) {
      error.value = back.error || t('id_docs.upload_failed')
      return
    }

    const result = await updateProfile({ idFrontPath: front.path, idBackPath: back.path })
    if (!result.success) {
      error.value = result.error || t('id_docs.upload_failed')
      return
    }

    emit('verified')
    close()
  } catch (e: any) {
    error.value = e?.data?.error?.message || t('id_docs.upload_failed')
  } finally {
    uploading.value = false
  }
}

function clearSides() {
  for (const side of [sides.front, sides.back]) {
    if (side.preview) URL.revokeObjectURL(side.preview)
    side.file = null
    side.preview = ''
  }
}

function close() {
  if (uploading.value) return
  stopCamera()
  emit('update:modelValue', false)
}

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      step.value = 1
      error.value = ''
      clearSides()
    } else {
      stopCamera()
    }
  },
)

onBeforeUnmount(() => {
  stopCamera()
  clearSides()
})
</script>

<style scoped>
.idv-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-md);
  z-index: 1000;
}

.idv-modal {
  position: relative;
  width: 100%;
  max-width: 440px;
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: var(--space-xl);
  box-shadow: var(--shadow-card);
  max-height: 90vh;
  overflow-y: auto;
}

.idv-close {
  position: absolute;
  top: var(--space-md);
  inset-inline-end: var(--space-md);
  background: transparent;
  border: none;
  font-size: var(--fs-lg);
  color: var(--color-text-tertiary);
  cursor: pointer;
}

.idv-title {
  font-size: var(--fs-lg);
  font-weight: 700;
  text-align: center;
  color: var(--color-text-primary);
  margin-bottom: var(--space-lg);
}

.idv-steps {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-sm);
  margin-bottom: var(--space-md);
}

.idv-step {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--fs-sm);
  font-weight: 700;
  color: var(--color-text-tertiary);
}

.idv-step.active {
  color: var(--color-cta);
}

.idv-step.done {
  color: var(--color-success);
}

.idv-step-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--color-bg);
  border: 1.5px solid currentColor;
  font-size: var(--fs-xs);
}

.idv-step-line {
  width: 28px;
  height: 2px;
  background: var(--color-border);
}

.idv-helper {
  font-size: var(--fs-sm);
  color: var(--color-text-secondary);
  text-align: center;
  margin-bottom: var(--space-md);
}

.idv-camera {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.idv-video {
  width: 100%;
  border-radius: var(--radius-md);
  background: #000;
  aspect-ratio: 3 / 2;
  object-fit: cover;
}

.idv-actions {
  display: flex;
  gap: var(--space-sm);
}

.idv-actions .btn {
  flex: 1;
}

.idv-choices {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-sm);
}

.idv-choice {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-lg);
  border: 2px dashed var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg);
  color: var(--color-text-primary);
  font-weight: 600;
  font-size: var(--fs-sm);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.idv-choice:hover {
  border-color: var(--color-cta);
  color: var(--color-cta);
}

.idv-preview-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-sm);
}

.idv-preview {
  width: 100%;
  max-height: 240px;
  object-fit: contain;
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border-light);
  background: var(--color-bg);
}

.idv-retake {
  align-self: center;
}

.idv-hidden {
  display: none;
}

.idv-error {
  background: rgba(239, 68, 68, 0.12);
  color: var(--color-error);
  padding: var(--space-sm);
  border-radius: var(--radius-sm);
  font-size: var(--fs-sm);
  margin: var(--space-md) 0 0;
  text-align: center;
}

.idv-footer {
  display: flex;
  gap: var(--space-sm);
  margin-top: var(--space-lg);
}

.idv-footer .btn {
  flex: 1;
}
</style>
