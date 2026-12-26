import assert from 'node:assert/strict'
import { test } from 'node:test'
import { refillBasket, refillNote } from '../src/lib/order-again.ts'

test('order again keeps what can be bought and names what cannot', () => {
  const { selection, missing } = refillBasket(
    [{ productId: 1, productName: 'Pandesal', quantity: 3, notes: 'hot' }, { productId: 2, productName: 'Ensaymada', quantity: 1 }, { productId: 9, productName: 'Gone', quantity: 1 }],
    [{ id: 1, inStock: true }, { id: 2, inStock: false }],
  )
  assert.deepEqual(selection, { 1: { quantity: 3, notes: 'hot' } })
  assert.deepEqual(missing, ['Ensaymada', 'Gone'])
  assert.match(refillNote(missing), /Not available now: Ensaymada, Gone\./)
  assert.doesNotMatch(refillNote([]), /Not available/)
})
