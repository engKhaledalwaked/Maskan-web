export type RentPeriod = 'daily' | 'weekly' | 'monthly'

const RENT_PERIODS: RentPeriod[] = ['daily', 'weekly', 'monthly']

export function isRentPeriod(value: unknown): value is RentPeriod {
  return RENT_PERIODS.includes(value as RentPeriod)
}

/**
 * Next rent due date (YYYY-MM-DD) on or after `today`, counting whole periods
 * from the rent start date. Monthly dues keep the start day, clamped to the
 * month's last day (e.g. a 31st start is due on Feb 28/29).
 */
export function nextRentDueDate(startDate: string | null, period: RentPeriod | null, today: string): string | null {
  if (!startDate || !period || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return null
  if (startDate >= today) return startDate

  const start = toUtcDate(startDate)
  const now = toUtcDate(today)

  if (period === 'daily') return today
  if (period === 'weekly') {
    const elapsedDays = Math.round((now.getTime() - start.getTime()) / 86_400_000)
    const due = new Date(start)
    due.setUTCDate(start.getUTCDate() + Math.ceil(elapsedDays / 7) * 7)
    return formatUtcDate(due)
  }

  const startDay = start.getUTCDate()
  let months = (now.getUTCFullYear() - start.getUTCFullYear()) * 12 + (now.getUTCMonth() - start.getUTCMonth())
  let due = monthlyDue(start, months, startDay)
  if (formatUtcDate(due) < today) due = monthlyDue(start, ++months, startDay)
  return formatUtcDate(due)
}

function monthlyDue(start: Date, monthsAfter: number, startDay: number) {
  const year = start.getUTCFullYear()
  const month = start.getUTCMonth() + monthsAfter
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  return new Date(Date.UTC(year, month, Math.min(startDay, lastDay)))
}

function toUtcDate(value: string) {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(Date.UTC(year!, month! - 1, day!))
}

function formatUtcDate(date: Date) {
  return date.toISOString().slice(0, 10)
}
