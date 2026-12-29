import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deliveryLabels } from '../src/lib/rider-order.ts'

test('a delivery shows the km to the store until pickup, and hides an unknown distance', () => {
  const job = { distanceToPickupKm: 5.14, tripKm: 0.8 }
  assert.deepEqual(deliveryLabels(job, 'READY_FOR_PICKUP'), { store: 'Pick up from · 5.1 km away', client: 'Deliver to · 0.8 km from the store' })
  assert.equal(deliveryLabels(job, 'PICKED_UP').store, 'Pick up from')
  assert.deepEqual(deliveryLabels({ distanceToPickupKm: 0, tripKm: 0 }), { store: 'Pick up from', client: 'Deliver to' })
})
