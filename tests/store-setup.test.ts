import { test } from 'node:test'
import assert from 'node:assert/strict'
import { storeNeeds } from '../src/lib/store-setup.ts'

const all = { category: true, pin: true, gcash: true, products: true }

test('a finished store needs nothing', () => {
  assert.deepEqual(storeNeeds(all, { category: true, pin: true }), [])
})

test('a pin on the map that was never saved asks to save, not for a pin', () => {
  assert.deepEqual(storeNeeds({ ...all, category: false, pin: false }, { category: false, pin: true }), ['category', 'save'])
})

test('an empty store lists everything in page order', () => {
  assert.deepEqual(storeNeeds({ category: false, pin: false, gcash: false, products: false }, { category: false, pin: false }), ['category', 'pin', 'gcash', 'products'])
})
