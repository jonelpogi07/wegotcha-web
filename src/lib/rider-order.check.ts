// Self-check for rider-order.ts. Run: node src/lib/rider-order.check.ts
import assert from 'node:assert/strict'
import type { CodStatusDTO } from '@/types'
import {
  DELIVERY_STEPS,
  DELIVERY_STEPS_COD,
  codBadgeText,
  formatPeso,
  isClosedOrder,
  linkedFirst,
  linkedOrderState,
  secondsLeft,
  sortOpenOrders,
  stepIndex,
} from './rider-order.ts'

const cod = (c: Partial<CodStatusDTO>) =>
  ({ deliveredCount: 0, unlockAt: 3, unlocked: false, maxTotal: 1000, withinCap: true, message: null, ...c }) as CodStatusDTO

assert.equal(codBadgeText(cod({ deliveredCount: 1 })), 'Complete 2 more paid orders to unlock COD')
assert.equal(codBadgeText(cod({ deliveredCount: 3, unlocked: true, withinCap: false })), 'COD is available for orders up to ₱1,000')
assert.equal(codBadgeText(cod({ deliveredCount: 3, unlocked: true })), null)

assert.equal(stepIndex(DELIVERY_STEPS, 'PICKED_UP'), 5)
assert.equal(stepIndex(DELIVERY_STEPS_COD, 'PICKED_UP'), 4)
assert.equal(stepIndex(DELIVERY_STEPS, 'CANCELLED'), -1)
assert.equal(stepIndex(DELIVERY_STEPS_COD, 'PENDING_PAYMENT'), -1)

const now = new Date('2026-12-12T10:00:00+08:00')

assert.equal(secondsLeft('2026-12-12T10:01:00', now), 60)
assert.equal(secondsLeft('2026-12-12T09:00:00', now), 0)
assert.equal(secondsLeft(null, now), 0)

assert.equal(isClosedOrder('CANCELLED'), true)
assert.equal(isClosedOrder('REJECTED_BY_MERCHANT'), true)
assert.equal(isClosedOrder('DELIVERED'), false)
assert.equal(isClosedOrder('SEARCHING_RIDER'), false)

const order = (id: number, paymentMethod: string, deliveryFee: number, searchStartedAt: string) =>
  ({ id, paymentMethod, deliveryFee, searchStartedAt })
const openOrders = [
  order(1, 'COD', 80, '2026-12-12T09:00:00'),
  order(2, 'ONLINE_PAYMENT', 40, '2026-12-12T08:00:00'),
  order(3, 'COD', 120, '2026-12-12T10:00:00'),
]
assert.deepEqual(sortOpenOrders(openOrders, 'server').map((o) => o.id), [1, 2, 3]) // default: as sent
assert.deepEqual(sortOpenOrders(openOrders, 'new').map((o) => o.id), [3, 1, 2])
assert.deepEqual(sortOpenOrders(openOrders, 'fee').map((o) => o.id), [3, 1, 2])
assert.deepEqual(openOrders.map((o) => o.id), [1, 2, 3]) // input is not changed

assert.equal(formatPeso(39), '₱39')
assert.equal(formatPeso(1250.5), '₱1,250.50')

assert.equal(linkedOrderState(2, [{ id: 2 }], []), 'open')
assert.equal(linkedOrderState(9, [{ id: 2 }], [{ id: 9 }]), 'mine')
assert.equal(linkedOrderState(9, [{ id: 2 }], []), 'gone')
assert.equal(linkedOrderState(9, undefined, []), null)
assert.deepEqual(linkedFirst([{ id: 1 }], [{ id: 1 }, { id: 3 }], 3), [{ id: 3 }, { id: 1 }])

console.log('rider-order.check: ok')
