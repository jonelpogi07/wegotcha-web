import { test } from 'node:test'
import assert from 'node:assert/strict'
import { areaCard, countLabel, deliveryNote, nothingChosen } from '../src/lib/area.ts'

const user = { id: 1 }

test('the card on top of a list', () => {
  assert.equal(areaCard({ user: null, hasHome: false, plain: true, kms: [] }), null) // a guest has no pin to set
  assert.equal(areaCard({ user, hasHome: false, plain: true, kms: [2] }), 'home')
  assert.equal(areaCard({ user, hasHome: true, plain: true, kms: [600, null] }), 'empty')
  assert.equal(areaCard({ user, hasHome: true, plain: true, kms: [600, 15] }), null)
  assert.equal(areaCard({ user, hasHome: true, plain: false, kms: [] }), null) // a filter hid them, not the area
})

test('titles count what is near only when something is', () => {
  assert.equal(countLabel('12 stores', [1, 15, 15.1, null]), '12 stores · 2 near you')
  assert.equal(countLabel('12 stores', [null, 600]), '12 stores')
})

test('nothing chosen means no text, category or filter', () => {
  assert.equal(nothingChosen(['', undefined, null, []]), true)
  assert.equal(nothingChosen(['', ['FOOD']]), false)
  assert.equal(nothingChosen([false]), false)
})

test('a store without riders cannot deliver; a far one only warns', () => {
  assert.equal(deliveryNote({ ridersNearby: false }, 600, 15)?.blocks, true)
  assert.equal(deliveryNote({ ridersNearby: true }, 20.4, 15)?.blocks, false)
  assert.equal(deliveryNote({ ridersNearby: true }, 14.9, 15), null)
  assert.equal(deliveryNote({}, null, 15), null) // an older server, or no home pin
})
