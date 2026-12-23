// Shared rules and wording for the QR/PIN two people use when they meet. No `@/` imports: node --test cannot resolve the alias.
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
  GIG: { button: 'Show arrival code', note: 'Only show this when you are together. After it is used, nobody can report a no-show.' },
  PICKUP: { button: 'Show pickup code', note: 'Only show this when the rider is with you and has the order.' },
  DELIVERY: { button: 'Show delivery code', note: 'Show this only once you have your order. It marks the order as delivered.' },
  STAY: { button: 'Show check-in code', note: 'Only show this when you are with the host at the property.' },
}

export const ENTER_COPY: Record<ArrivalKind, { button: string; note: string }> = {
  GIG: { button: "Enter the client's code", note: 'Ask the client to open their arrival code when you are together.' },
  PICKUP: { button: "Enter the store's code", note: 'Ask the store to open the pickup code when you have the order.' },
  DELIVERY: { button: "Enter the client's code", note: 'Hand over the order, then ask the client to tap Show delivery code. It is a new code, not the one from the store.' },
  STAY: { button: "Enter the guest's code", note: 'Ask the guest to open the check-in code when they arrive.' },
}

const DISPUTE_LINES: Record<string, string> = {
  CLIENT_NOT_RECEIVED: 'The client says the order did not arrive. Admin will check it.',
  STORE_NOT_THERE: 'The rider says the store was not there. Admin will check it.',
  RIDER_NOT_THERE: 'The store says the rider did not come. Admin will check it.',
  CLIENT_NOT_THERE: 'The rider says the client was not there. Admin will check it.',
}

/** What was reported about an order still on its way, or null when nobody reported anything. */
export function disputeLine(order: { status: string; flagReason?: string | null }): string | null {
  if (order.status !== 'READY_FOR_PICKUP' && order.status !== 'PICKED_UP') return null
  return DISPUTE_LINES[order.flagReason ?? ''] ?? null
}
