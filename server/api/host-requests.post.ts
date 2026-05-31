import { createHash } from 'node:crypto'
import { getSupabaseServiceClient } from '../utils/supabase'
import { consumeVerifiedOtp } from '../utils/otp'
import {
  errorResponse,
  successResponse,
  validationErrorResponse,
} from '../utils/helpers'

const MAX_ID_FILE_SIZE = 5 * 1024 * 1024
const ALLOWED_ID_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

export default defineEventHandler(async (event) => {
  const parts = await readMultipartFormData(event)

  if (!parts?.length) {
    return validationErrorResponse({ form: ['بيانات الطلب مطلوبة'] })
  }

  const fields = new Map<string, string>()
  const files = new Map<string, NonNullable<typeof parts>[number]>()

  for (const part of parts) {
    if (!part.name) continue
    if (part.filename) {
      files.set(part.name, part)
    } else {
      fields.set(part.name, part.data.toString('utf8').trim())
    }
  }

  const errors: Record<string, string[]> = {}
  const firstName = fields.get('firstName') || ''
  const lastName = fields.get('lastName') || ''
  const phone = normalizeJordanPhone(fields.get('phone') || '')
  const email = fields.get('email') || null
  const password = fields.get('password') || ''
  const idFront = files.get('idFront')
  const idBack = files.get('idBack')

  if (!firstName) errors.firstName = ['الاسم الأول مطلوب']
  if (!lastName) errors.lastName = ['الاسم الأخير مطلوب']
  if (!phone || phone.length < 10) errors.phone = ['رقم الهاتف مطلوب']
  if (!password || password.length < 8) errors.password = ['كلمة المرور يجب أن تكون 8 أحرف على الأقل']
  validateIdFile(idFront, 'idFront', errors)
  validateIdFile(idBack, 'idBack', errors)

  if (Object.keys(errors).length) {
    return validationErrorResponse(errors)
  }

  // Confirm OTP for the phone number was verified.
  const phoneVerified = await consumeVerifiedOtp({
    identifier: phone,
    channel: 'phone',
    purpose: 'registration',
  })
  if (!phoneVerified) {
    return errorResponse(
      'OTP_REQUIRED',
      'يجب التحقق من رقم الهاتف عبر رمز التحقق قبل إرسال الطلب',
    )
  }

  if (email) {
    const emailVerified = await consumeVerifiedOtp({
      identifier: email,
      channel: 'email',
      purpose: 'registration',
    })
    if (!emailVerified) {
      return errorResponse(
        'OTP_REQUIRED',
        'يجب التحقق من البريد الإلكتروني عبر رمز التحقق قبل إرسال الطلب',
      )
    }
  }

  let supabase
  try {
    supabase = getSupabaseServiceClient()
  } catch (error: any) {
    return errorResponse('SERVICE_ROLE_REQUIRED', error.statusMessage || 'إعدادات رفع الوثائق غير مكتملة')
  }

  const timestamp = Date.now()
  const folder = `host-requests/${phone.replace(/[^0-9]/g, '')}/${timestamp}`
  const frontPath = `${folder}/id-front.${fileExtension(idFront!.type)}`
  const backPath = `${folder}/id-back.${fileExtension(idBack!.type)}`

  const frontUpload = await supabase.storage
    .from('id-documents')
    .upload(frontPath, idFront!.data, { contentType: idFront!.type, upsert: false })

  if (frontUpload.error) {
    return errorResponse('UPLOAD_FAILED', frontUpload.error.message)
  }

  const backUpload = await supabase.storage
    .from('id-documents')
    .upload(backPath, idBack!.data, { contentType: idBack!.type, upsert: false })

  if (backUpload.error) {
    return errorResponse('UPLOAD_FAILED', backUpload.error.message)
  }

  const { data, error } = await supabase
    .from('host_requests')
    .insert({
      first_name: firstName,
      last_name: lastName,
      phone,
      email,
      password_hash: hashPendingPassword(password),
      id_front_url: frontPath,
      id_back_url: backPath,
      status: 'pending',
    })
    .select('id, status, created_at')
    .single()

  if (error) {
    return errorResponse('HOST_REQUEST_FAILED', error.message)
  }

  return successResponse({ request: data }, 'تم إرسال طلب المالك بنجاح')
})

function validateIdFile(file: any, field: string, errors: Record<string, string[]>) {
  if (!file) {
    errors[field] = ['صورة الهوية مطلوبة']
    return
  }

  if (!ALLOWED_ID_TYPES.has(file.type || '')) {
    errors[field] = ['نوع الصورة يجب أن يكون JPG أو PNG أو WebP']
    return
  }

  if (file.data.length > MAX_ID_FILE_SIZE) {
    errors[field] = ['حجم الصورة يجب ألا يتجاوز 5MB']
  }
}

function normalizeJordanPhone(phone: string) {
  const cleaned = phone.replace(/[\s-]/g, '')
  if (cleaned.startsWith('+')) return cleaned
  if (cleaned.startsWith('962')) return `+${cleaned}`
  if (cleaned.startsWith('0')) return `+962${cleaned.slice(1)}`
  return `+962${cleaned}`
}

function fileExtension(type = '') {
  if (type.includes('png')) return 'png'
  if (type.includes('webp')) return 'webp'
  return 'jpg'
}

function hashPendingPassword(password: string) {
  return createHash('sha256').update(password).digest('hex')
}
