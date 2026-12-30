// Shared rules and wording for the QR/PIN two people use when they meet. No `@/` imports: node --test cannot resolve the alias.
import { t } from './t.ts'
export type ArrivalKind = 'GIG' | 'PICKUP' | 'DELIVERY' | 'STAY'

/** What the QR holds. The server checks only the PIN; kind and id let the scanner refuse someone else's code. */
export const qrText = (kind: ArrivalKind, id: number, pin: string) => `wegotcha:${kind}:${id}:${pin}`

/** The PIN in a scanned QR, or null when the QR is not for this gig, order or stay. */
export function pinFromQr(text: string, kind: ArrivalKind, id: number): string | null {
  const prefix = `wegotcha:${kind}:${id}:`
  const pin = text.startsWith(prefix) ? text.slice(prefix.length) : ''
  return /^\d{4}$/.test(pin) ? pin : null
}

export const SHOW_COPY: Record<ArrivalKind, { button: string; note: string }> = {
  GIG: { button: t('Show arrival code'), note: t('Only show this when you are together. After it is used, nobody can report a no-show.') },
  PICKUP: { button: t('Show pickup code'), note: t('Only show this when the rider is with you and has the order.') },
  DELIVERY: { button: t('Show delivery code'), note: t('Show this only once you have your order. It marks the order as delivered.') },
  STAY: { button: t('Show check-in code'), note: t('Only show this when you are with the host at the property.') },
}

export const ENTER_COPY: Record<ArrivalKind, { button: string; note: string }> = {
  GIG: { button: t('Enter the client\'s code'), note: t('Ask the client to open their arrival code when you are together.') },
  PICKUP: { button: t('Enter the store\'s code'), note: t('Ask the store to open the pickup code when you have the order.') },
  DELIVERY: { button: t('Enter the client\'s code'), note: t('Hand over the order, then ask the client to tap Show delivery code. It is a new code, not the one from the store.') },
  STAY: { button: t('Enter the guest\'s code'), note: t('Ask the guest to open the check-in code when they arrive.') },
}

/** The message after the code was right. */
export const ENTERED_COPY: Record<ArrivalKind, { title: string; note?: string }> = {
  GIG: { title: t('Arrival confirmed'), note: t('You can start now.') },
  PICKUP: { title: t('Order picked up'), note: t('Go to the client now.') },
  DELIVERY: { title: t('Order delivered') },
  STAY: { title: t('Guest checked in') },
}

const DISPUTE_LINES: Record<string, string> = {
  CLIENT_NOT_RECEIVED: t('The client says the order did not arrive. Admin will check it.'),
  STORE_NOT_THERE: t('The rider says the store was not there. Admin will check it.'),
  RIDER_NOT_THERE: t('The store says the rider did not come. Admin will check it.'),
  CLIENT_NOT_THERE: t('The rider says the client was not there. Admin will check it.'),
}

/** What was reported about an order still on its way, or null when nobody reported anything. */
export function disputeLine(order: { status: string; flagReason?: string | null }): string | null {
  if (order.status !== 'READY_FOR_PICKUP' && order.status !== 'PICKED_UP') return null
  return DISPUTE_LINES[order.flagReason ?? ''] ?? null
}
