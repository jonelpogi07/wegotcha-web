import { test } from 'node:test'
import assert from 'node:assert/strict'
import { coinsText, dedupeById, requestDate } from '../src/lib/wallet-history.ts'

test('money in and money out carry their sign', () => {
  assert.equal(coinsText(50), '+50 GigCoins')
  assert.equal(coinsText(1), '+1 GigCoin')
  assert.equal(coinsText(-25), '-25 GigCoins')
  assert.equal(coinsText(-1), '-1 GigCoin')
})

test('date is shown in Manila time', () => {
  assert.equal(requestDate('2026-12-19T16:30:00Z'), 'Dec 20, 2026')
  assert.equal(requestDate(null), '')
})

test('dedupe by id, newest first', () => {
  const rows = dedupeById([{ id: 1 }, { id: 3 }, { id: 1 }, { id: 2 }])
  assert.deepEqual(rows.map((r) => r.id), [3, 2, 1])
})
