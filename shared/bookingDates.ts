export type BookingRentalType = 'daily' | 'weekly' | 'monthly' | 'yearly'

export const AMMAN_TIME_ZONE = 'Asia/Amman'

export const MINIMUM_STAY_DAYS: Record<BookingRentalType, number> = {
  daily: 1,
  weekly: 7,
  monthly: 30,
  yearly: 365,
}

const DAY_IN_MS = 86_400_000
const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

export function ammanTodayIso(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: AMMAN_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)

  const year = parts.find((part) => part.type === 'year')?.value
  const month = parts.find((part) => part.type === 'month')?.value
  const day = parts.find((part) => part.type === 'day')?.value

  if (!year || !month || !day) {
    throw new Error('Could not resolve the current date in Asia/Amman')
  }

  return `${year}-${month}-${day}`
}

export function dateOnlyToDayIndex(value: string): number | null {
  const match = DATE_ONLY_PATTERN.exec(value)
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const timestamp = Date.UTC(year, month - 1, day)
  const resolved = new Date(timestamp)

  if (
    resolved.getUTCFullYear() !== year ||
    resolved.getUTCMonth() !== month - 1 ||
    resolved.getUTCDate() !== day
  ) {
    return null
  }

  return Math.floor(timestamp / DAY_IN_MS)
}

export function addDaysToDateOnly(value: string, days: number): string {
  const dayIndex = dateOnlyToDayIndex(value)
  if (dayIndex === null) return ''
  return new Date((dayIndex + Math.trunc(days)) * DAY_IN_MS).toISOString().slice(0, 10)
}

export function stayLengthInDays(startDate: string, endDate: string): number {
  const start = dateOnlyToDayIndex(startDate)
  const end = dateOnlyToDayIndex(endDate)
  if (start === null || end === null || end <= start) return 0
  return end - start
}

export function minimumEndDate(startDate: string, rentalType: BookingRentalType): string {
  return addDaysToDateOnly(startDate, MINIMUM_STAY_DAYS[rentalType])
}

export function billingPeriodCount(
  rentalType: BookingRentalType,
  startDate: string,
  endDate: string,
): number {
  const days = stayLengthInDays(startDate, endDate)
  if (!days) return 0
  return Math.ceil(days / MINIMUM_STAY_DAYS[rentalType])
}

export function estimatedBookingTotal(
  unitPrice: number,
  rentalType: BookingRentalType,
  startDate: string,
  endDate: string,
): number {
  if (!Number.isFinite(unitPrice) || unitPrice <= 0) return 0
  const periods = billingPeriodCount(rentalType, startDate, endDate)
  return periods ? +(unitPrice * periods).toFixed(2) : 0
}
