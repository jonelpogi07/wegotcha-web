// Pure helpers for Delivery rider orders. No React/DOM imports so node can run the check.
import { t } from './t.ts'
import { parseManilaDateTime } from './date-time.ts'
import { distanceMeters } from './geo.ts'
import type { CodStatusDTO, MerchantOrderStatus } from '@/types'

export interface OrderStep<S extends string = string> {
  status: S
  label: string
}

export type OrderViewer = 'client' | 'store' | 'rider'

/** Ordered happy path for Delivery orders paid online (client point of view). */
export const DELIVERY_STEPS: OrderStep<MerchantOrderStatus>[] = [
  { status: 'PENDING_MERCHANT', label: t('Waiting for the store') },
  { status: 'SEARCHING_RIDER', label: t('Finding a rider') },
  { status: 'PENDING_PAYMENT', label: t('Pay the store') },
  { status: 'PREPARING', label: t('Preparing your order') },
  { status: 'READY_FOR_PICKUP', label: t('Ready for rider pickup') },
  { status: 'PICKED_UP', label: t('Rider is on the way') },
  { status: 'DELIVERED', label: t('Delivered') },
]
/** COD orders skip the payment step. */
export const DELIVERY_STEPS_COD = DELIVERY_STEPS.filter((s) => s.status !== 'PENDING_PAYMENT')

/** Wording each user sees in their own point of view. */
const ROLE_STEP_LABELS: Record<OrderViewer, Partial<Record<MerchantOrderStatus, string>>> = {
  client: {},
  store: {
    PENDING_MERCHANT: t('Confirm the order'),
    PENDING_PAYMENT: t('Waiting for the client to pay'),
    PREPARING: t('Prepare the order'),
    PICKED_UP: t('Rider picked up the order'),
  },
  rider: {
    PENDING_PAYMENT: t('Waiting for the client to pay the store'),
    PREPARING: t('Store is preparing the order'),
    PICKED_UP: t('On the way to the client'),
  },
}

/** Steps with labels written for the current viewer. COD orders skip the payment step. */
export function deliverySteps(viewer: OrderViewer, cod: boolean): OrderStep<MerchantOrderStatus>[] {
  return DELIVERY_STEPS.filter((s) => !cod || s.status !== 'PENDING_PAYMENT').map((s) => ({
    status: s.status,
    label: ROLE_STEP_LABELS[viewer][s.status] ?? s.label,
  }))
}

/** Position of status in steps; -1 for exits (cancelled, expired, rejected) and statuses the variant skips. */
export function stepIndex(steps: readonly OrderStep[], status: string): number {
  return steps.findIndex((s) => s.status === status)
}

export function formatPeso(n: number): string {
  const d = Number.isInteger(n) ? 0 : 2
  return `₱${n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`
}

/** Why COD is unavailable, or null when the client can pick it. */
export function codBadgeText(c: CodStatusDTO): string | null {
  if (!c.unlocked) return t('Complete {0} more paid orders to unlock COD', c.unlockAt - c.deliveredCount)
  if (!c.withinCap) return t('COD is available for orders up to {0}', formatPeso(c.maxTotal))
  return null
}

/** How the open-orders list is ordered. 'server' keeps the order the server sent. */
export type OrderSort = 'server' | 'new' | 'fee'

/** Where the order from a notification is now. Null until both lists are known. */
export function linkedOrderState(id: number | null, open: readonly { id: number }[] | undefined, mine: readonly { id: number }[] | undefined): 'open' | 'mine' | 'gone' | null {
  if (id === null) return null
  if (mine?.some((job) => job.id === id)) return 'mine'
  if (!open) return null
  return open.some((job) => job.id === id) ? 'open' : 'gone'
}

/** Puts the order from a notification first, also when a filter would hide it. */
export function linkedFirst<T extends { id: number }>(shown: T[], open: readonly T[], id: number | null): T[] {
  const linked = open.find((job) => job.id === id)
  return linked ? [linked, ...shown.filter((job) => job.id !== id)] : shown
}

/** Ordered copy of the open orders. */
export function sortOpenOrders<
  T extends { deliveryFee: number; searchStartedAt: string },
>(jobs: readonly T[], sort: OrderSort): T[] {
  if (sort === 'server') return [...jobs]
  return [...jobs].sort((a, b) =>
    sort === 'fee'
      ? b.deliveryFee - a.deliveryFee
      : b.searchStartedAt.localeCompare(a.searchStartedAt))
}

/** A suspended rider takes nothing new, but still finishes the orders they already hold. Same rule as the server. */
export function canDeliver(rider: { status: string } | null | undefined): boolean {
  return rider?.status === 'APPROVED' || rider?.status === 'SUSPENDED'
}

/** Orders that ended without delivery: cancelled, expired, or declined by the store. */
/** Statuses where a rider may be attached and the order is still moving. */
export const IN_FLIGHT_ORDER_STATUSES = ['SEARCHING_RIDER', 'PENDING_PAYMENT', 'PREPARING', 'READY_FOR_PICKUP', 'PICKED_UP']

/** Still on the road: once the rider hands the order over, the map, GPS and keep-awake stop. */
export function isMoving(order: { rider?: unknown; status: string; riderDeliveredAt?: string | null }): boolean {
  return Boolean(order.rider) && IN_FLIGHT_ORDER_STATUSES.includes(order.status) && !order.riderDeliveredAt
}

/** What the store itself is paid. COD: the rider pays the store at pickup and keeps the delivery fee from the client's cash. */
export function storeReceives(order: { paymentMethod: string; totalPayable: number; deliveryFee: number }): number {
  return order.paymentMethod === 'COD' ? order.totalPayable - order.deliveryFee : order.totalPayable
}

/** The store's delivery fee handover applies to online orders only; COD settles at the door. */
export function riderFeeOwed(order: { paymentMethod: string; riderFeePaidAt: string | null }): boolean {
  return order.paymentMethod !== 'COD' && !order.riderFeePaidAt
}

/** Short ETA line for the client or store; null when there is no estimate. Before pickup the estimate covers the whole trip. */
export function etaLabel(viewer: 'client' | 'store', status: string, minutes: number | null | undefined): string | null {
  if (minutes == null) return null
  const n = `${Math.max(1, Math.round(minutes))} min`
  if (status === 'PICKED_UP') return viewer === 'client' ? t('About {0} away', n) : t('About {0} to the client', n)
  return viewer === 'client' ? t('Rider is about {0} from your door', n) : t('Delivery in about {0}', n)
}

const CLOSED_STATUSES = ['CANCELLED', 'EXPIRED', 'REJECTED_BY_MERCHANT']

export function isClosedOrder(status: string): boolean {
  return CLOSED_STATUSES.includes(status)
}

export type DoorStage = 'waiting' | 'canReturn' | 'returning'

/** Where a picked-up order is when the client is not at the door; null while everything is normal. */
export function doorStage(order: { status: string; waitStartedAt?: string | null; waitEndsAt?: string | null; returnStartedAt?: string | null }, now: Date): DoorStage | null {
  if (order.status !== 'PICKED_UP') return null
  if (order.returnStartedAt) return 'returning'
  if (!order.waitStartedAt) return null
  return secondsLeft(order.waitEndsAt, now) > 0 ? 'waiting' : 'canReturn'
}

/** The one main button on the rider's delivery: drive to the next stop, enter a code, or bring the order back. */
export function riderMain(order: Parameters<typeof doorStage>[0], now: Date): 'go' | 'code' | 'return' | null {
  if (order.status === 'PREPARING') return 'go'
  if (order.status === 'READY_FOR_PICKUP') return 'code'
  if (order.status !== 'PICKED_UP') return null
  const stage = doorStage(order, now)
  return stage === 'returning' ? 'go' : stage === 'canReturn' ? 'return' : 'code'
}

/** Same 150 m as the server: only a rider at the store can say nobody is there. */
export const atStore = (order: { merchantLat: number; merchantLng: number }, at: { lat: number; lng: number } | null | undefined) =>
  Boolean(at) && distanceMeters(at!, { lat: order.merchantLat, lng: order.merchantLng }) <= 150

/** The store can stop an order it accepted, until the rider has the items. */
export const storeCanCancel = (status: string) => ['SEARCHING_RIDER', 'PENDING_PAYMENT', 'PREPARING', 'READY_FOR_PICKUP'].includes(status)

/** The rider can hand an order back until they have the items, the delivery fee, or a payment the store is still checking. */
export const riderCanDrop = (order: { status: string; paymentSubmittedAt?: string | null; riderFeePaidAt?: string | null }) =>
  !order.riderFeePaidAt && (order.status === 'PENDING_PAYMENT' ? !order.paymentSubmittedAt : order.status === 'PREPARING' || order.status === 'READY_FOR_PICKUP')

/** Whole seconds until deadline, never negative; 0 when there is no deadline. */
export function secondsLeft(deadline: string | null | undefined, now: Date): number {
  if (!deadline) return 0
  return Math.max(0, Math.ceil(((parseManilaDateTime(deadline)?.getTime() ?? now.getTime()) - now.getTime()) / 1000))
}

/** Same rule as the server: a GCash order leaves the store once the rider got the delivery fee, or reported it missing. */
export function pickupReady(order: { paymentMethod: string; riderFeePaidAt?: string | null; riderFeeReportedAt?: string | null }): boolean {
  return order.paymentMethod === 'COD' || Boolean(order.riderFeePaidAt || order.riderFeeReportedAt)
}

/** The two small labels on a rider's delivery, with the km. Once the food is picked up, the way to the store no longer matters; 0 km means unknown. */
export function deliveryLabels(job: { distanceToPickupKm: number; tripKm: number }, status?: string): { store: string; client: string } {
  return {
    store: job.distanceToPickupKm > 0 && status !== 'PICKED_UP' ? t('Pick up from · {0} km away', job.distanceToPickupKm.toFixed(1)) : t('Pick up from'),
    client: job.tripKm > 0 ? t('Deliver to · {0} km from the store', job.tripKm.toFixed(1)) : t('Deliver to'),
  }
}
