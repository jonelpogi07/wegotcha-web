import { test } from 'node:test'
import assert from 'node:assert/strict'
import { firstProblem, hasDraft, oneLine, priceState, priceText } from '../src/lib/post-composer.ts'

test('a gig without a valid price is never ready', () => {
  assert.equal(priceState('', 20), 'empty')
  assert.equal(priceState('0', 20), 'low')
  assert.equal(priceState('19', 20), 'low')
  assert.equal(priceState('20', 20), 'ok')
})

test('Post goes to the first missing thing only, words before price before pop-ups', () => {
  const all = { photos: 'x', payment: 'x', pastDate: 'x', schedule: 'x', venue: 'x', amount: 'x', title: 'x' }
  assert.equal(firstProblem(all), 'title')
  assert.equal(firstProblem({ ...all, title: null }), 'amount')
  assert.equal(firstProblem({ ...all, title: null, amount: null }), 'venue')
  assert.equal(firstProblem({ title: null, photos: 'x' }), 'photos')
  assert.equal(firstProblem({ title: null, amount: null }), null)
})

test('closing asks only when something was typed or added', () => {
  const blank = { title: ' ', description: '', amount: '', photos: 0 }
  assert.equal(hasDraft(blank), false)
  assert.equal(hasDraft({ ...blank, title: 'Linis' }), true)
  assert.equal(hasDraft({ ...blank, description: 'Dalawang kwarto' }), true)
  assert.equal(hasDraft({ ...blank, amount: '5' }), true)
  assert.equal(hasDraft({ ...blank, photos: 1 }), true)
})

test('the words stay one line of text, also when pasted', () => {
  assert.equal(oneLine('Linis ng bahay\r\n\n  dalawang kwarto'), 'Linis ng bahay dalawang kwarto')
  assert.equal(oneLine('Linis ng '), 'Linis ng ')
})

test('a service price keeps its centavos', () => {
  assert.equal(priceText('99.50'), '99.50')
  assert.equal(priceText('₱1,500.255'), '1500.25')
  assert.equal(priceText('1.2.3'), '1.2')
  assert.equal(priceText('abc'), '')
  assert.equal(priceState(priceText('.'), 0.01), 'low')
})
