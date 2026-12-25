// The server decides; these only say the same rules in words. No `@/` runtime imports: node --test cannot resolve the alias.
import { formatManilaDateTime } from './date-time.ts'
import { formatPeso } from './rider-order.ts'
import type { StayStatus } from '@/types'

export const DOWNPAYMENT_PERCENTS = [0, 20, 30, 50] as const

export const REFUND_RULE =
  'You get all of it back if the host cancels, or if you cancel 3 or more days before check-in. If you cancel later or do not arrive, the host keeps it. You pay the host directly, so the host sends refunds, not wegotcha.'

export interface DownpaymentStay {
  status: StayStatus
  checkIn: string
  clientTotal: number
  downpaymentAmount: number
  paymentDeadline: string | null
  paymentSubmittedAt: string | null
  paymentReference: string | null
  paymentConfirmedAt: string | null
  downpaymentRefund: number | null
}

/** Whole pesos of the total the guest pays, service fee included. */
export function downpaymentOf(clientTotal: number, percent: number): number {
  return Math.round((clientTotal * percent) / 100)
}

/** What happened to the downpayment and what this side does next; null when there is nothing to say. */
export function downpaymentNote(stay: DownpaymentStay, side: 'guest' | 'owner'): string | null {
  const guest = side === 'guest'
  const amount = formatPeso(stay.downpaymentAmount)
  if (stay.status === 'AWAITING_PAYMENT') {
    if (stay.paymentSubmittedAt) {
      return guest
        ? `You sent ${amount}. Waiting for the host to check their GCash.`
        : `The guest says they sent ${amount}, reference ${stay.paymentReference}. Look for it in your GCash before you answer.`
    }
    const by = formatManilaDateTime(stay.paymentDeadline, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
    if (!guest) return `Waiting for the guest to send ${amount} before ${by}. If they do not, the dates open again.`
    return stay.paymentReference
      ? `The host did not find your payment. Check your GCash receipt and send it again before ${by}.`
      : `Send ${amount} to the host before ${by} to keep your dates.`
  }
  if (stay.downpaymentRefund == null) {
    if (stay.status !== 'CANCELLED' || !stay.paymentReference) return null
    return guest
      ? `The host said your ${amount} did not arrive. Admin was told. Keep your GCash receipt.`
      : `You said the ${amount} with reference ${stay.paymentReference} did not arrive. Admin was told.`
  }
  const refund = formatPeso(stay.downpaymentRefund)
  if (stay.downpaymentRefund > 0) {
    return guest
      ? `The host must return your ${refund} downpayment by GCash. If they do not, report the host.`
      : `Return ${refund} to the guest by GCash, to the number that paid you.`
  }
  return guest ? `The host keeps the ${amount} downpayment.` : `You keep the ${amount} downpayment.`
}

/** Read before a cancel is confirmed. Empty when no money was sent. */
export function cancelNote(stay: DownpaymentStay, today: string, side: 'guest' | 'owner'): string {
  if (!stay.paymentSubmittedAt && !stay.paymentConfirmedAt) return ''
  const amount = formatPeso(stay.downpaymentAmount)
  if (side === 'owner') return `You must return ${amount} to the guest by GCash.`
  const daysLeft = (Date.parse(stay.checkIn) - Date.parse(today)) / 86_400_000
  return stay.paymentConfirmedAt && daysLeft < 3
    ? `Check-in is less than 3 days away, so the host keeps your ${amount} downpayment.`
    : `The host must return your ${amount} downpayment.`
}

export interface GcashFields {
  accountName: string
  number: string
  qrUrl: string
}

/** The first problem with a GCash account, or null. Same rules as the server. */
export function gcashError({ accountName, number, qrUrl }: GcashFields): string | null {
  if (!accountName.trim()) return 'Enter the name on your GCash account'
  if (!/^09\d{9}$/.test(number.replace(/[\s()-]/g, '').replace(/^\+?63/, '0'))) return 'Enter an 11-digit GCash number that starts with 09'
  return qrUrl ? null : 'Add your GCash QR code'
}
