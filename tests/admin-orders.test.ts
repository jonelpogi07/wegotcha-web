import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { canMarkChecked, FLAG_TEXT, isFinished, problemOrders } from '../src/lib/admin-orders.ts'

test('a delivered order is finished, so a flag on it can be cleared', () => {
  for (const status of ['DELIVERED', 'CANCELLED', 'EXPIRED', 'REJECTED_BY_MERCHANT'] as const) assert.equal(isFinished(status), true, status)
  for (const status of ['PENDING_PAYMENT', 'READY_FOR_PICKUP', 'PICKED_UP'] as const) assert.equal(isFinished(status), false, status)
})

test('every problem people can report has plain words', () => {
  const source = readFileSync(new URL('../src/lib/arrival-code.ts', import.meta.url), 'utf8')
  const reported = [...source.split('DISPUTE_LINES')[1].matchAll(/^ {2}([A-Z_]+):/gm)].map((m) => m[1])
  assert.equal(reported.length, 4)
  for (const reason of reported) assert.ok(FLAG_TEXT[reason], reason)
})

test('a stuck order can be cleared, but an open one somebody reported must be settled', () => {
  assert.equal(canMarkChecked({ status: 'PREPARING', flagReason: 'RIDER_STALE' }), true)
  assert.equal(canMarkChecked({ status: 'PICKED_UP', flagReason: 'CLIENT_NOT_RECEIVED' }), false)
  assert.equal(canMarkChecked({ status: 'CANCELLED', flagReason: 'CLIENT_NOT_RECEIVED' }), true)
})

test('a payment nobody confirmed stays until somebody does', () => {
  assert.equal(canMarkChecked({ status: 'PENDING_PAYMENT', flagReason: 'RIDER_NOT_CONFIRMING' }), false)
  assert.equal(canMarkChecked({ status: 'PREPARING', flagReason: 'RIDER_NOT_CONFIRMING' }), true)
})

test('a late delivery fee shows once, in the fee list where it can be marked paid', () => {
  const late = { id: 1, flagReason: 'RIDER_FEE_UNPAID' }
  const stale = { id: 2, flagReason: 'RIDER_STALE' }
  assert.deepEqual(problemOrders([late, stale], [{ id: 1 }, { id: 2 }]), [stale])
  assert.deepEqual(problemOrders([late], []), [late])
})
