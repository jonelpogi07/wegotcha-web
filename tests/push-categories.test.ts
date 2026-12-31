import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PUSH_CATEGORIES } from '../src/lib/push-categories.ts'

test('alertKindsMatchTheServer', () => {
  assert.deepEqual(PUSH_CATEGORIES.map((c) => c.id), ['chat', 'rider-jobs', 'my-gigs', 'orders', 'wallet', 'nearby-gigs', 'account'])
})
