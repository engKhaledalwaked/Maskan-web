/**
 * MyFatoorah payment gateway helpers.
 * Test base: https://apitest.myfatoorah.com  (use with test API key)
 * Prod base: https://api.myfatoorah.com
 *
 * Set the following env vars:
 *   MYFATOORAH_API_KEY        — bearer token
 *   MYFATOORAH_BASE_URL       — full host (defaults to test)
 *   PUBLIC_SITE_URL           — used for callback URLs
 */

interface InvoiceItem {
  ItemName: string
  Quantity: number
  UnitPrice: number
}

interface CreateInvoiceParams {
  amount: number
  customerName: string
  customerEmail?: string | null
  customerPhone: string
  invoiceItems: InvoiceItem[]
  callbackUrl: string
  webhookUrl?: string
  userDefinedField?: string
}

interface CreateInvoiceResult {
  isSuccess: boolean
  invoiceId?: number
  paymentUrl?: string
  error?: string
}

function baseUrl() {
  return process.env.MYFATOORAH_BASE_URL || 'https://apitest.myfatoorah.com'
}

function apiKey() {
  const key = process.env.MYFATOORAH_API_KEY
  if (!key) throw new Error('MYFATOORAH_API_KEY is not set')
  return key
}

export async function createMyFatoorahInvoice(params: CreateInvoiceParams): Promise<CreateInvoiceResult> {
  try {
    const body: Record<string, unknown> = {
      InvoiceValue: params.amount,
      CustomerName: params.customerName,
      DisplayCurrencyIso: 'JOD',
      CustomerEmail: params.customerEmail || undefined,
      MobileCountryCode: '+962',
      CustomerMobile: params.customerPhone.replace(/^\+962/, ''),
      CallBackUrl: params.callbackUrl,
      ErrorUrl: `${params.callbackUrl}?status=error`,
      Language: 'ar',
      InvoiceItems: params.invoiceItems,
      UserDefinedField: params.userDefinedField,
    }
    if (params.webhookUrl) {
      body.WebhookUrl = params.webhookUrl
    }

    const response = await fetch(`${baseUrl()}/v2/SendPayment`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })

    const json = await response.json()
    if (!response.ok || !json.IsSuccess) {
      return {
        isSuccess: false,
        error: json?.Message || `MyFatoorah error ${response.status}`,
      }
    }

    return {
      isSuccess: true,
      invoiceId: json.Data?.InvoiceId,
      paymentUrl: json.Data?.InvoiceURL,
    }
  } catch (err: any) {
    return {
      isSuccess: false,
      error: err?.message || 'gateway_unreachable',
    }
  }
}

export async function getPaymentStatus(invoiceId: number | string) {
  const response = await fetch(`${baseUrl()}/v2/getPaymentStatus`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ Key: String(invoiceId), KeyType: 'InvoiceId' }),
  })
  return response.json()
}
