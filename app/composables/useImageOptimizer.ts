export interface OptimizeOptions {
  /** Longest-side cap in pixels; larger images are scaled down to this. */
  maxDimension?: number
  /** WebP quality, 0..1. Higher = better quality, larger file. */
  quality?: number
  /** Output mime type. Defaults to WebP. */
  mimeType?: 'image/webp' | 'image/jpeg'
}

// Animated/vector formats must not be rasterized through the canvas (it would
// flatten animation / lose vectors), so they are passed through untouched.
const SKIP_TYPES = new Set(['image/gif', 'image/svg+xml'])

/**
 * Client-side image optimizer. Resizes oversized images and re-encodes them to
 * WebP at a high quality before upload — typically cutting a multi-megabyte
 * phone photo down to a few hundred KB with no visible loss of display quality.
 *
 * Runs entirely in the browser via the Canvas API (no dependency). On any
 * failure or when optimization would not help, it returns the original file so
 * an upload never breaks because of optimization.
 */
export function useImageOptimizer() {
  function buildFileName(originalName: string, mimeType: string): string {
    const ext = mimeType === 'image/webp' ? 'webp' : 'jpg'
    const base = originalName.replace(/\.[^./\\]+$/, '') || 'image'
    return `${base}.${ext}`
  }

  async function optimizeImage(file: File, options: OptimizeOptions = {}): Promise<File> {
    const {
      maxDimension = 1920,
      quality = 0.82,
      mimeType = 'image/webp',
    } = options

    // Only run in the browser and only for raster images we can safely re-encode.
    if (typeof document === 'undefined' || typeof createImageBitmap !== 'function') {
      return file
    }
    if (!file.type.startsWith('image/') || SKIP_TYPES.has(file.type)) {
      return file
    }

    let bitmap: ImageBitmap
    try {
      bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions)
    } catch {
      return file
    }

    try {
      const { width, height } = bitmap
      if (!width || !height) return file

      const scale = Math.min(1, maxDimension / Math.max(width, height))
      const targetWidth = Math.max(1, Math.round(width * scale))
      const targetHeight = Math.max(1, Math.round(height * scale))

      const canvas = document.createElement('canvas')
      canvas.width = targetWidth
      canvas.height = targetHeight

      const ctx = canvas.getContext('2d')
      if (!ctx) return file
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight)

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, mimeType, quality),
      )
      if (!blob) return file

      // Keep whichever is smaller — for already-tiny images the original may win.
      if (blob.size >= file.size) {
        return file
      }

      return new File([blob], buildFileName(file.name, mimeType), {
        type: mimeType,
        lastModified: Date.now(),
      })
    } catch {
      return file
    } finally {
      bitmap.close?.()
    }
  }

  return { optimizeImage }
}
