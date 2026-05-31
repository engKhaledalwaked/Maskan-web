import type { OptimizeOptions } from './useImageOptimizer'

interface UploadOptions {
  bucket: 'avatars' | 'property-images' | 'id-documents'
  path: string
  contentType?: string
  upsert?: boolean
  cacheControl?: string
  /** Optimization preset, or false to upload the file untouched (e.g. PDFs). */
  optimize?: OptimizeOptions | false
}

interface UploadResult {
  success: boolean
  url?: string
  path?: string
  error?: string
}

// We compress images down to a few hundred KB before upload, so the original
// can be large — only reject truly oversized files here. The bucket itself
// still enforces its own (post-compression) 5MB limit as a safety net.
const RAW_MAX_BYTES = 15 * 1024 * 1024
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

// Per-bucket optimization tuned to keep display quality while saving space.
// Property photos stay sharp on large screens (1920px), avatars are small.
const BUCKET_PRESETS: Record<string, OptimizeOptions> = {
  'property-images': { maxDimension: 1920, quality: 0.82 },
  avatars: { maxDimension: 512, quality: 0.85 },
}

function extensionForType(type: string): string {
  if (type === 'image/webp') return 'webp'
  if (type === 'image/png') return 'png'
  if (type === 'image/jpeg') return 'jpg'
  return type.split('/')[1] || 'bin'
}

function replaceExtension(path: string, type: string): string {
  return `${path.replace(/\.[^./\\]+$/, '')}.${extensionForType(type)}`
}

export function useStorageUpload() {
  const supabase = useSupabaseClient()
  const { ensureValidToken } = useAuth()

  function validateFile(file: File): string | null {
    if (!ALLOWED_TYPES.has(file.type)) return 'نوع الصورة غير مدعوم (JPG/PNG/WebP فقط)'
    if (file.size > RAW_MAX_BYTES) return 'حجم الصورة يجب ألا يتجاوز 15 ميغابايت'
    return null
  }

  // The cached storage client captures the auth token once at creation and does
  // not auto-refresh it. Refresh the token if needed and push the current one
  // into the client so uploads don't fail with a stale/expired session.
  async function syncSession() {
    await ensureValidToken()
    const accessToken = useCookie<string | null>('maskan_access_token').value
    const refreshToken = useCookie<string | null>('maskan_refresh_token').value
    if (accessToken && refreshToken) {
      await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken }).catch(() => {})
    }
  }

  async function uploadImage(file: File, options: UploadOptions): Promise<UploadResult> {
    const validationError = validateFile(file)
    if (validationError) return { success: false, error: validationError }

    const { optimizeImage } = useImageOptimizer()

    let finalFile = file
    const preset = options.optimize === false
      ? null
      : (options.optimize || BUCKET_PRESETS[options.bucket] || null)
    if (preset && file.type.startsWith('image/')) {
      finalFile = await optimizeImage(file, preset)
    }

    const finalPath = replaceExtension(options.path, finalFile.type)

    await syncSession()

    const { error } = await supabase.storage
      .from(options.bucket)
      .upload(finalPath, finalFile, {
        contentType: options.contentType || finalFile.type,
        upsert: options.upsert ?? true,
        // Unique, immutable paths — cache aggressively to cut bandwidth/egress.
        cacheControl: options.cacheControl ?? '31536000',
      })

    if (error) {
      return { success: false, error: error.message }
    }

    if (options.bucket === 'id-documents') {
      // private bucket — return path only, callers should request a signed URL
      return { success: true, path: finalPath }
    }

    const { data } = supabase.storage.from(options.bucket).getPublicUrl(finalPath)
    return { success: true, url: data.publicUrl, path: finalPath }
  }

  async function uploadAvatar(file: File, userId: string): Promise<UploadResult> {
    const path = `${userId}/avatar-${Date.now()}`
    return uploadImage(file, { bucket: 'avatars', path })
  }

  async function uploadPropertyImages(files: File[], hostId: string, buildingId?: string) {
    const folder = buildingId || `draft-${Date.now()}`
    const results: UploadResult[] = []
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      if (!file) continue
      const path = `${hostId}/${folder}/${Date.now()}-${i}`
      results.push(await uploadImage(file, { bucket: 'property-images', path }))
    }
    return results
  }

  return {
    uploadImage,
    uploadAvatar,
    uploadPropertyImages,
    validateFile,
  }
}
