import { formatPrice as formatLocalizedPrice } from '../utils/formatters'

export function useUtils() {
  const { locale } = useI18n()
  const dateLocale = computed(() => (locale.value === 'ar' ? 'ar-JO' : 'en-GB'))

  function formatPrice(price: number, currency = 'JOD'): string {
    return formatLocalizedPrice(price, currency, locale.value)
  }

  function formatDate(date: string | Date, options?: Intl.DateTimeFormatOptions): string {
    return new Date(date).toLocaleDateString(dateLocale.value, options)
  }

  function formatDateTime(date: string | Date): string {
    return new Date(date).toLocaleString(dateLocale.value)
  }

  return {
    formatPrice,
    formatDate,
    formatDateTime,
  }
}
