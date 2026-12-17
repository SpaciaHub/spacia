import { randomUUID } from 'crypto'
import Reservation, { IReservation } from '../models/Reservation'
import { paystackHeaders } from './paystack'

export const retryAt = () => new Date(Date.now() + 60_000)

export function startRefund() {
  return {
    status: 'refunding' as const, refund_status: 'processing' as const,
    refund_reference: randomUUID(), reconcile_at: retryAt(), settlement_version: 1,
  }
}

export function startPayout(recipient: string) {
  return {
    payout_status: 'processing' as const, payout_reference: randomUUID(),
    payout_recipient: recipient, reconcile_at: retryAt(), settlement_version: 1,
  }
}

async function request(path: string, payload?: object) {
  const response = await fetch('https://api.paystack.co/' + path, {
    headers: paystackHeaders(), signal: AbortSignal.timeout(10000),
    ...(payload ? { method: 'POST', body: JSON.stringify(payload) } : {}),
  })
  const result = await response.json() as any
  if (response.ok && result.status) return result.data
  // A missing transfer can be resubmitted with the SAME durable reference.
  if (!payload && response.status === 404) return null
  throw new Error('Provider response inconclusive')
}

// Every attempt is committed before network I/O. Only a confirmed terminal
// failure can unlock a fresh reference. Timeouts keep the same recipient and ID.
export async function settle(r: IReservation, initial = false) {
  const refund = r.status === 'refunding' || r.status === 'refunded'
  const ref = refund ? r.refund_reference : r.payout_reference
  if (!ref || (refund ? r.refund_status : r.payout_status) !== 'processing') return
  const key = refund ? 'refund_status' : 'payout_status'
  const identity = { _id: r._id, [key]: 'processing', [refund ? 'refund_reference' : 'payout_reference']: ref }
  try {
    let result
    if (!initial) {
      if (refund) {
        const refunds = await request('refund?reference=' + encodeURIComponent(ref))
        if (!Array.isArray(refunds)) throw new Error('Refund status unavailable')
        result = refunds.find(item => item.reference === ref)
        if (refunds.length && !result) throw new Error('Refund reference mismatch')
      } else {
        result = await request('transfer/verify/' + encodeURIComponent(ref))
      }
    }
    if (!result && r.settlement_version === 1) {
      if (!refund && !r.payout_recipient) throw new Error('Missing payout recipient')
      result = refund
        ? await request('refund', { transaction: r.reference, reference: ref })
        : await request('transfer', {
          source: 'balance', amount: Math.round(r.landlord_amount * 100),
          recipient: r.payout_recipient, reference: ref, reason: 'Spacia move-in deposit',
        })
    }
    if (!result || result.reference !== ref) throw new Error('Unconfirmed settlement reference')
    const amount = (refund ? r.deposit_amount : r.landlord_amount) * 100
    if (Number(result.amount) !== amount || result.currency !== 'NGN') throw new Error('Unexpected amount or currency')
    const status = result.status === (refund ? 'processed' : 'success') ? (refund ? 'done' : 'paid')
      : ['failed', 'reversed'].includes(result.status) ? 'failed' : 'processing'
    if (status === 'processing') return
    const completed = refund && status === 'done' ? { status: 'refunded' } : {}
    await Reservation.updateOne(identity, {
      $set: { [key]: status, ...completed }, $unset: { reconcile_at: 1 },
    })
  } catch (err) {
    console.warn('[settlement] awaiting reconciliation', r._id, (err as Error).message)
  }
}

// Never return the stored recipient code to a browser.
export async function settlementResult(id: unknown) {
  const reservation = await Reservation.findById(id)
  if (!reservation) throw new Error('Missing reservation')
  return { reservation, payout_status: reservation.payout_status, refund_status: reservation.refund_status }
}
