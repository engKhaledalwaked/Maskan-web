export function useValidators() {
  const { t } = useI18n()

  const validators = {
    email(value: string): string | null {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!value) return t('validation.email_required')
      if (!emailRegex.test(value)) return t('validation.email_invalid')
      return null
    },

    password(value: string): string | null {
      if (!value) return t('validation.password_required')
      if (value.length < 8) return t('validation.password_min')
      return null
    },

    phone(value: string): string | null {
      const phoneRegex = /^(?:\+?962|0)?7[789]\d{7}$/
      if (!value) return t('validation.phone_required')
      if (!phoneRegex.test(value.replace(/[\s-]/g, ''))) {
        return t('validation.phone_invalid')
      }
      return null
    },
  }

  function validateForm(
    fields: Record<string, string>,
    rules: Record<string, (v: string) => string | null>
  ) {
    const errors: string[] = []

    for (const [field, value] of Object.entries(fields)) {
      const validator = rules[field]
      if (!validator) continue
      const error = validator(value)
      if (error) errors.push(error)
    }

    return {
      valid: errors.length === 0,
      errors,
    }
  }

  return {
    validators,
    validateForm,
  }
}
