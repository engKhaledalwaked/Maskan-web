import { ammanToday, displayName } from './external-properties'
import { defaultImageFor } from './listings'
import { nextRentDueDate } from '../../shared/rentSchedule'

export const TENANT_RENTAL_COLUMNS =
  'id, title, category, city, address_text, photo_url, rent_amount, rent_period, rent_start_date, tenant_id, invited_tenant_id, tenant_status, host:profiles!managed_external_properties_host_id_fkey(first_name, last_name, phone)'

/**
 * Tenant-facing shape. The owner's phone is shared only after the tenant has
 * confirmed the rental.
 */
export function mapRentalForTenant(row: any) {
  const host = Array.isArray(row.host) ? row.host[0] : row.host
  const confirmed = row.tenant_status === 'confirmed'
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    city: row.city,
    address: row.address_text,
    photo: row.photo_url || defaultImageFor(row.category),
    rentAmount: row.rent_amount === null ? null : Number(row.rent_amount),
    rentPeriod: row.rent_period,
    rentStartDate: row.rent_start_date,
    nextPaymentDate: confirmed ? nextRentDueDate(row.rent_start_date, row.rent_period, ammanToday()) : null,
    status: confirmed ? ('confirmed' as const) : ('pending' as const),
    owner: {
      name: displayName(host) || '—',
      phone: confirmed ? host?.phone || null : null,
    },
  }
}
