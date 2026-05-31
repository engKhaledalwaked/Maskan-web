import { getSupabaseClient } from '../../utils/supabase'
import { getCurrentUser } from '../../utils/auth'
import {
  errorResponse,
  successResponse,
  unauthorizedResponse,
} from '../../utils/helpers'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)
  if (!user) return unauthorizedResponse()

  // Buildings owned
  const { data: buildings, error: buildErr } = await supabase
    .from('buildings')
    .select('id, name_ar, name_en, avg_rating, review_count, units (id, status)')
    .eq('host_id', user.id)
    .eq('is_active', true)

  if (buildErr) return errorResponse('STATS_FETCH_FAILED', buildErr.message)

  const totalProperties = buildings?.length || 0
  let totalUnits = 0
  let availableUnits = 0
  let occupiedUnits = 0

  for (const b of buildings || []) {
    const units = (b.units || []) as any[]
    totalUnits += units.length
    availableUnits += units.filter((u) => u.status === 'available').length
    occupiedUnits += units.filter((u) => u.status === 'occupied').length
  }

  const buildingIds = (buildings || []).map((b) => b.id)

  // Bookings totals
  let confirmedBookings = 0
  let pendingBookings = 0
  let totalRevenue = 0
  const monthlyRevenue: Record<string, number> = {}

  if (buildingIds.length) {
    const { data: bookings } = await supabase
      .from('bookings')
      .select('status, total_price, created_at, building_id')
      .in('building_id', buildingIds)

    for (const b of bookings || []) {
      if (b.status === 'pending') pendingBookings += 1
      if (b.status === 'confirmed' || b.status === 'completed') {
        confirmedBookings += 1
        const price = Number(b.total_price) || 0
        totalRevenue += price
        const monthKey = String(b.created_at).slice(0, 7) // YYYY-MM
        monthlyRevenue[monthKey] = (monthlyRevenue[monthKey] || 0) + price
      }
    }
  }

  // Build last 6 months series
  const now = new Date()
  const series: Array<{ month: string; revenue: number }> = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    series.push({ month: key, revenue: monthlyRevenue[key] || 0 })
  }

  // Average rating across owned buildings
  const ratings = (buildings || []).map((b) => Number(b.avg_rating) || 0).filter((r) => r > 0)
  const avgRating = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0

  // Recent bookings (last 5)
  let recentBookings: any[] = []
  if (buildingIds.length) {
    const { data } = await supabase
      .from('bookings')
      .select('id, status, total_price, start_date, end_date, created_at, building:buildings (name_ar)')
      .in('building_id', buildingIds)
      .order('created_at', { ascending: false })
      .limit(5)
    recentBookings = data || []
  }

  return successResponse({
    totalProperties,
    totalUnits,
    availableUnits,
    occupiedUnits,
    confirmedBookings,
    pendingBookings,
    totalRevenue,
    avgRating: +avgRating.toFixed(2),
    monthlyRevenueSeries: series,
    recentBookings,
  })
})
