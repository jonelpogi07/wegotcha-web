import type { MerchantOrderStatus } from '@/types'
import { disputeLine } from './arrival-code.ts'

export const ORDER_STATUS_LABELS: Record<MerchantOrderStatus, string> = {
  PENDING_MERCHANT: 'Waiting for the store',
  SEARCHING_RIDER: 'Finding a rider',
  PENDING_PAYMENT: 'Waiting for payment',
  PREPARING: 'Being prepared',
  READY_FOR_PICKUP: 'Ready for pickup',
  PICKED_UP: 'On the way',
  DELIVERED: 'Delivered',
  REJECTED_BY_MERCHANT: 'Declined by the store',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Timed out',
}

export const isFinished = (status: MerchantOrderStatus) =>
  status === 'DELIVERED' || status === 'CANCELLED' || status === 'EXPIRED' || status === 'REJECTED_BY_MERCHANT'

/** An open order somebody reported must be settled, and an unconfirmed payment would be flagged again at once. */
export const canMarkChecked = (order: { status: MerchantOrderStatus; flagReason?: string | null }) =>
  isFinished(order.status) || (!disputeLine(order) && !(order.status === 'PENDING_PAYMENT' && order.flagReason === 'RIDER_NOT_CONFIRMING'))

/** Flagged orders, without late fees that the fee list already shows with their Mark paid button. */
export const problemOrders = <T extends { id: number; flagReason?: string | null }>(flagged: T[], fees: { id: number }[]) =>
  flagged.filter((order) => order.flagReason !== 'RIDER_FEE_UNPAID' || !fees.some((fee) => fee.id === order.id))

/** Why the server flagged an order, in plain words. The keys are the server's reasons. */
export const FLAG_TEXT: Record<string, string> = {
  CLIENT_NOT_RECEIVED: 'The customer says the order did not arrive.',
  CLIENT_NOT_THERE: 'The rider says the customer was not there.',
  STORE_NOT_THERE: 'The rider says the store was not there.',
  PAID_CANCELLED: 'Cancelled after the customer paid by GCash. Check that the store gave the money back.',
  RIDER_NOT_THERE: 'The store says the rider did not come.',
  PAYMENT_DISPUTE: 'The customer says they paid, but the store did not receive it.',
  RIDER_NOT_CONFIRMING: 'The customer says they paid, but nobody has confirmed it.',
  RIDER_STALE: 'Nothing has happened on this order for a long time.',
  RIDER_FEE_UNPAID: 'The store has not paid the rider the delivery fee.',
}
