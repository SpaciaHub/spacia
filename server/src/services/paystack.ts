import crypto from 'crypto'

export const PAYSTACK_SECRET = () => process.env.PAYSTACK_SECRET_KEY || ''

// CLIENT_URL may hold several comma-separated origins (used for CORS); links need just the first.
export function clientUrl() {
  return (process.env.CLIENT_URL || 'http://localhost:3001').split(',')[0].trim().replace(/\/$/, '')
}

export function paymentMode() {
  const key = PAYSTACK_SECRET()
  if (key.startsWith('sk_live_')) return 'live'
  if (key.startsWith('sk_test_')) return 'test'
  return 'missing'
}

export function listingCheckoutReady() {
  if (paymentMode() === 'missing') return false
  try {
    const url = new URL(clientUrl())
    return paymentMode() === 'live'
      ? url.protocol === 'https:' && !['localhost', '127.0.0.1'].includes(url.hostname)
      : ['https:', 'http:'].includes(url.protocol)
  } catch { return false }
}

export function paystackHeaders() {
  return {
    Authorization: `Bearer ${PAYSTACK_SECRET()}`,
    'Content-Type': 'application/json',
  }
}

// Asks Paystack for the transaction and returns it only if it succeeded for exactly
// the expected amount (kobo) in NGN.
export async function checkTransaction(reference: string, expectedKobo: number) {
  const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: paystackHeaders(),
    signal: AbortSignal.timeout(10000),
  })
  const data = await response.json() as any
  const tx = data?.data
  if (!response.ok || !data?.status || !tx || tx.reference !== reference) return null
  if (tx.status === 'failed' || tx.status === 'abandoned') return { failed: true as const }
  if (tx.status !== 'success') return null
  if (tx.reference !== reference || Number(tx.amount) !== expectedKobo || tx.currency !== 'NGN') {
    console.error(`[paystack] amount mismatch for ${reference}: got ${tx.amount} ${tx.currency}, expected ${expectedKobo}`)
    return null
  }
  return { failed: false as const, tx }
}

export async function fetchSuccessfulTransaction(reference: string, expectedKobo: number) {
  const result = await checkTransaction(reference, expectedKobo)
  return result && !result.failed ? result.tx : null
}

export function isValidWebhookSignature(rawBody: Buffer | undefined, signature: unknown) {
  if (!rawBody || typeof signature !== 'string' || !PAYSTACK_SECRET()) return false
  const expected = crypto.createHmac('sha512', PAYSTACK_SECRET()).update(rawBody).digest('hex')
  const a = Buffer.from(expected)
  const b = Buffer.from(signature)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}
