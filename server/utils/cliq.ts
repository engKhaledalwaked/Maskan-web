import { randomBytes } from 'node:crypto'
import { getSupabaseServiceClient } from './supabase'

// Unambiguous characters only (no 0/O, 1/I/L) so the code is easy to copy into a transfer note.
const REFERENCE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const OPEN_REQUEST_HOURS = 24

export function generateCliqReference() {
  const bytes = randomBytes(6)
  return `MSK-${Array.from(bytes, (byte) => REFERENCE_ALPHABET[byte % REFERENCE_ALPHABET.length]).join('')}`
}

interface CliqPaymentRequest {
  userId: string
  purpose: 'subscription' | 'boost'
  relatedId: string | null
  amount: number
  metadata: Record<string, unknown> & { userDefinedField: string }
  /** Registered account name; the CliQ sender name must match it. */
  payerName: string
}

/**
 * Records a pending payment that staff confirm from the dashboard once the CliQ
 * transfer arrives. An identical open request from the last 24 hours is reused,
 * so double-clicking "pay" does not create duplicate requests to reconcile.
 */
export async function createCliqPaymentRequest(request: CliqPaymentRequest) {
  const config = useRuntimeConfig()
  const admin = getSupabaseServiceClient()
  const since = new Date(Date.now() - OPEN_REQUEST_HOURS * 60 * 60 * 1000).toISOString()

  let openQuery = admin
    .from('payments')
    .select('id, amount, gateway_invoice_id, gateway_metadata')
    .eq('user_id', request.userId)
    .eq('purpose', request.purpose)
    .eq('gateway_provider', 'cliq')
    .eq('status', 'pending')
    .gte('created_at', since)
    .order('created_at', { ascending: false })
  openQuery = request.relatedId ? openQuery.eq('related_id', request.relatedId) : openQuery.is('related_id', null)
  const { data: openRequests, error: openError } = await openQuery
  if (openError) return { error: openError.message }

  let payment = (openRequests || []).find(
    (row) =>
      row.gateway_metadata?.userDefinedField === request.metadata.userDefinedField &&
      Number(row.amount) === request.amount,
  )

  if (!payment) {
    const { data, error } = await admin
      .from('payments')
      .insert({
        user_id: request.userId,
        purpose: request.purpose,
        related_id: request.relatedId,
        amount: request.amount,
        currency: 'JOD',
        status: 'pending',
        gateway_provider: 'cliq',
        gateway_invoice_id: generateCliqReference(),
        gateway_metadata: { ...request.metadata, payerName: request.payerName },
      })
      .select('id, amount, gateway_invoice_id, gateway_metadata')
      .single()
    if (error) return { error: error.message }
    payment = data
  }

  return {
    data: {
      method: 'cliq' as const,
      paymentId: payment.id,
      reference: payment.gateway_invoice_id,
      amount: Number(payment.amount),
      currency: 'JOD',
      alias: config.cliqAlias as string,
      accountName: config.cliqAccountName as string,
      payerName: request.payerName,
      activationHours: OPEN_REQUEST_HOURS,
    },
  }
}
