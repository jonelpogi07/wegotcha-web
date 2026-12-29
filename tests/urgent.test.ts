import { test } from 'node:test'
import assert from 'node:assert/strict'
import { toggleUrgent, urgentOnly } from '../src/lib/urgent.ts'

test('the Urgent button is on only when urgent is the only schedule chosen', () => {
  assert.equal(urgentOnly(['URGENT']), true)
  assert.equal(urgentOnly(['URGENT', 'FLEXIBLE']), false)
  assert.equal(urgentOnly([]), false)
  assert.equal(urgentOnly(undefined), false)
})

test('tapping Urgent shows only urgent gigs, tapping again shows any schedule', () => {
  assert.deepEqual(toggleUrgent(undefined), ['URGENT'])
  assert.deepEqual(toggleUrgent(['SCHEDULED']), ['URGENT'])
  assert.equal(toggleUrgent(['URGENT']), undefined)
})
