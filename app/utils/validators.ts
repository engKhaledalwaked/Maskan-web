export interface ValidationResult {
  valid: boolean
  errors: string[]
}

export const validators = {
  email(value: string): string | null {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!value) return 'البريد الإلكتروني مطلوب'
    if (!emailRegex.test(value)) return 'البريد الإلكتروني غير صالح'
    return null
  },

  password(value: string): string | null {
    if (!value) return 'كلمة المرور مطلوبة'
    if (value.length < 8) return 'كلمة المرور يجب أن تكون 8 أحرف على الأقل'
    return null
  },

  fullName(value: string): string | null {
    if (!value) return 'الاسم الكامل مطلوب'
    if (value.length < 2) return 'الاسم قصير جداً'
    if (value.length > 100) return 'الاسم طويل جداً'
    return null
  },

  phone(value: string): string | null {
    const phoneRegex = /^(?:\+?962|0)?7[789]\d{7}$/
    if (!value) return null
    if (!phoneRegex.test(value.replace(/[\s-]/g, ''))) {
      return 'رقم الهاتف غير صالح'
    }
    return null
  },

  idNumber(value: string): string | null {
    if (!value) return null
    if (value.length !== 10) return 'رقم الهوية يجب أن يكون 10 أرقام'
    if (!/^\d+$/.test(value)) return 'رقم الهوية يجب أن يحتوي على أرقام فقط'
    return null
  },
}

export function validateForm(
  fields: Record<string, string>,
  rules: Record<string, (v: string) => string | null>
): ValidationResult {
  const errors: string[] = []

  for (const [field, value] of Object.entries(fields)) {
    const validator = rules[field]
    if (validator) {
      const error = validator(value)
      if (error) errors.push(error)
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}
