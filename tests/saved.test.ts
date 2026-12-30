import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isSaved, onlySaved, toggleSaved } from '../src/lib/saved.ts'

test('a tap saves and a second tap removes only that item', () => {
  const store = toggleSaved([], 'MERCHANT', 7, 'Store')
  const both = toggleSaved(store, 'GIG', 7, 'Gig')
  assert.deepEqual(both.map((f) => f.name), ['Gig', 'Store'])
  assert.deepEqual(toggleSaved(both, 'GIG', 7, 'Gig'), store)
  assert.equal(isSaved(store, 'GIG', 7), false)
  assert.equal(isSaved(undefined, 'GIG', 7), false)
})

test('the Saved filter keeps saved items of its own kind, and waits for the list', () => {
  const saved = toggleSaved([], 'GIG', 1, 'Gig')
  const items = [{ id: 1 }, { id: 2 }]
  assert.deepEqual(onlySaved(items, true, 'GIG', saved), [{ id: 1 }])
  assert.deepEqual(onlySaved(items, true, 'MERCHANT', saved), [])
  assert.equal(onlySaved(items, false, 'GIG', saved), items)
  assert.equal(onlySaved(items, true, 'GIG', undefined), items)
})
