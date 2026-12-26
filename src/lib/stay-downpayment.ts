// The server decides; these only say the same rules in words. No `@/` runtime imports: node --test cannot resolve the alias.
import { t } from './t.ts'
import { formatManilaDateTime } from './date-time.ts'
import { formatPeso } from './rider-order.ts'
import type { StayStatus } from '@/types'

export const DOWNPAYMENT_PERCENTS = [0, 20, 30, 50] as const

export const REFUND_RULE =
  t('You get all of it back if the host cancels, or if you cancel 3 or more days before check-in. If you cancel later or do not arrive, the host keeps it. You pay the host directly, so the host sends refunds, not wegotcha.')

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
        ? t('You sent {0}. Waiting for the host to check their GCash.', amount)
        : t('The guest says they sent {0}, reference {1}. Look for it in your GCash before you answer.', amount, stay.paymentReference)
    }
    const by = formatManilaDateTime(stay.paymentDeadline, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
    if (!guest) return t('Waiting for the guest to send {0} before {1}. If they do not, the dates open again.', amount, by)
    return stay.paymentReference
      ? t('The host did not find your payment. Check your GCash receipt and send it again before {0}.', by)
      : t('Send {0} to the host before {1} to keep your dates.', amount, by)
  }
  if (stay.downpaymentRefund == null) {
    if (stay.status !== 'CANCELLED' || !stay.paymentReference) return null
    return guest
      ? t('The host said your {0} did not arrive. Admin was told. Keep your GCash receipt.', amount)
      : t('You said the {0} with reference {1} did not arrive. Admin was told.', amount, stay.paymentReference)
  }
  const refund = formatPeso(stay.downpaymentRefund)
  if (stay.downpaymentRefund > 0) {
    return guest
      ? t('The host must return your {0} downpayment by GCash. If they do not, report the host.', refund)
      : t('Return {0} to the guest by GCash, to the number that paid you.', refund)
  }
  return guest ? t('The host keeps the {0} downpayment.', amount) : t('You keep the {0} downpayment.', amount)
}

/** Read before a cancel is confirmed. Empty when no money was sent. */
export function cancelNote(stay: DownpaymentStay, today: string, side: 'guest' | 'owner'): string {
  if (!stay.paymentSubmittedAt && !stay.paymentConfirmedAt) return ''
  const amount = formatPeso(stay.downpaymentAmount)
  if (side === 'owner') return t('You must return {0} to the guest by GCash.', amount)
  const daysLeft = (Date.parse(stay.checkIn) - Date.parse(today)) / 86_400_000
  return stay.paymentConfirmedAt && daysLeft < 3
    ? t('Check-in is less than 3 days away, so the host keeps your {0} downpayment.', amount)
    : t('The host must return your {0} downpayment.', amount)
}

export interface GcashFields {
  accountName: string
  number: string
  qrUrl: string
}

/** The first problem with a GCash account, or null. Same rules as the server. */
export function gcashError({ accountName, number, qrUrl }: GcashFields): string | null {
  if (!accountName.trim()) return t('Enter the name on your GCash account')
  if (!/^09\d{9}$/.test(number.replace(/[\s()-]/g, '').replace(/^\+?63/, '0'))) return t('Enter an 11-digit GCash number that starts with 09')
  return qrUrl ? null : t('Add your GCash QR code')
}
