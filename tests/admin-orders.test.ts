import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { FLAG_TEXT, isFinished } from '../src/lib/admin-orders.ts'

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
