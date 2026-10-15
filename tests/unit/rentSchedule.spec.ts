import { describe, it, expect } from 'vitest'
import { nextRentDueDate } from '../../shared/rentSchedule'
import { buildTenantInviteLink, buildTenantInviteMessage } from '../../shared/tenantInvite'

describe('nextRentDueDate', () => {
  it('returns the start date when rent has not started yet', () => {
    expect(nextRentDueDate('2026-11-01', 'monthly', '2026-10-15')).toBe('2026-11-01')
  })

  it('returns null without a start date or period', () => {
    expect(nextRentDueDate(null, 'monthly', '2026-10-15')).toBeNull()
    expect(nextRentDueDate('2026-10-01', null, '2026-10-15')).toBeNull()
  })

  it('is due today for daily rent', () => {
    expect(nextRentDueDate('2026-10-01', 'daily', '2026-10-15')).toBe('2026-10-15')
  })

  it('counts whole weeks from the start', () => {
    expect(nextRentDueDate('2026-10-01', 'weekly', '2026-10-15')).toBe('2026-10-15')
    expect(nextRentDueDate('2026-10-01', 'weekly', '2026-10-16')).toBe('2026-10-22')
  })

  it('keeps the start day for monthly rent', () => {
    expect(nextRentDueDate('2026-01-10', 'monthly', '2026-10-15')).toBe('2026-11-10')
    expect(nextRentDueDate('2026-01-10', 'monthly', '2026-10-10')).toBe('2026-10-10')
  })

  it('clamps a 31st start to the end of shorter months', () => {
    expect(nextRentDueDate('2026-01-31', 'monthly', '2026-02-15')).toBe('2026-02-28')
    expect(nextRentDueDate('2026-01-31', 'monthly', '2026-03-01')).toBe('2026-03-31')
  })
})

describe('tenant WhatsApp invite', () => {
  const options = {
    tenantPhone: '+962791234567',
    ownerName: 'أحمد',
    propertyTitle: 'شقة الجبيهة',
    siteUrl: 'https://maskan.app/',
  }

  it('addresses wa.me with digits only', () => {
    expect(buildTenantInviteLink(options)).toMatch(/^https:\/\/wa\.me\/962791234567\?text=/)
  })

  it('pre-fills the owner name, property and registration link', () => {
    const message = buildTenantInviteMessage(options)
    expect(message).toContain('أحمد')
    expect(message).toContain('شقة الجبيهة')
    expect(message).toContain('https://maskan.app/auth/register')
    expect(decodeURIComponent(buildTenantInviteLink(options)!.split('?text=')[1]!)).toBe(message)
  })

  it('returns null for an empty phone', () => {
    expect(buildTenantInviteLink({ ...options, tenantPhone: '' })).toBeNull()
  })
})
