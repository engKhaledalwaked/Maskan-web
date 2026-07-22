import { formatPrice as formatLocalizedPrice } from '../utils/formatters'

export function useUtils() {
  const { locale } = useI18n()

  function formatPrice(price: number, currency = 'JOD'): string {
    return formatLocalizedPrice(price, currency, locale.value)
  }

  function formatDate(date: string | Date, locale = 'ar-JO'): string {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date(date))
  }

  function formatRelativeTime(date: string | Date, locale = 'ar-JO'): string {
    const now = new Date()
    const target = new Date(date)
    const diff = now.getTime() - target.getTime()

    const seconds = Math.floor(diff / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)

    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })

    if (days > 30) return formatDate(date, locale)
    if (days > 0) return rtf.format(-days, 'day')
    if (hours > 0) return rtf.format(-hours, 'hour')
    if (minutes > 0) return rtf.format(-minutes, 'minute')
    return rtf.format(-seconds, 'second')
  }

  function truncate(str: string, length: number): string {
    if (str.length <= length) return str
    return str.slice(0, length) + '...'
  }

  function capitalizeFirst(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1)
  }

  function slugify(str: string): string {
    return str
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^\w-]+/g, '')
      .replace(/--+/g, '-')
      .trim()
  }

  return {
    formatPrice,
    formatDate,
    formatRelativeTime,
    truncate,
    capitalizeFirst,
    slugify,
  }
}
