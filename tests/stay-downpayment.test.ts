import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cancelNote, DOWNPAYMENT_PERCENTS, downpaymentNote, downpaymentOf, gcashError } from '../src/lib/stay-downpayment.ts'

const stay = (over: object = {}) => ({
  status: 'AWAITING_PAYMENT' as const, checkIn: '2027-01-10', clientTotal: 1100, downpaymentAmount: 330,
  paymentDeadline: '2027-01-05T18:00:00', paymentSubmittedAt: null, paymentReference: null, paymentConfirmedAt: null,
  downpaymentRefund: null, ...over,
})

test('the downpayment is whole pesos of the total with the service fee, same as the server', () => {
  assert.deepEqual([...DOWNPAYMENT_PERCENTS], [0, 20, 30, 50])
  assert.equal(downpaymentOf(5280, 30), 1584)
  assert.equal(downpaymentOf(1001, 50), 501)
  assert.equal(downpaymentOf(1100, 0), 0)
})

test('each side reads what to do next', () => {
  assert.match(downpaymentNote(stay(), 'guest')!, /Send ₱330 .*before .*Jan.* 5/)
  assert.match(downpaymentNote(stay(), 'owner')!, /Waiting for the guest/)
  const sent = stay({ paymentSubmittedAt: '2027-01-05T10:00:00', paymentReference: '9012345' })
  assert.match(downpaymentNote(sent, 'guest')!, /Waiting for the host/)
  assert.match(downpaymentNote(sent, 'owner')!, /9012345/)
  const notFound = stay({ paymentReference: '9012345' })
  assert.match(downpaymentNote(notFound, 'guest')!, /did not find/)
})

test('after a cancel both sides read who has the money', () => {
  const back = stay({ status: 'CANCELLED', downpaymentRefund: 330 })
  assert.match(downpaymentNote(back, 'guest')!, /host must return your ₱330/)
  assert.match(downpaymentNote(back, 'owner')!, /Return ₱330/)
  const kept = stay({ status: 'NO_SHOW', downpaymentRefund: 0 })
  assert.match(downpaymentNote(kept, 'owner')!, /You keep/)
  assert.match(downpaymentNote(kept, 'guest')!, /host keeps/)
  assert.equal(downpaymentNote(stay({ status: 'CANCELLED' }), 'guest'), null)
  assert.equal(downpaymentNote(stay({ status: 'PENDING' }), 'guest'), null)
})

test('a guest is told before cancelling whether the money comes back', () => {
  const paid = stay({ status: 'CONFIRMED', paymentConfirmedAt: '2027-01-05T11:00:00', paymentSubmittedAt: '2027-01-05T10:00:00' })
  assert.match(cancelNote(paid, '2027-01-07', 'guest'), /must return your ₱330/)
  assert.match(cancelNote(paid, '2027-01-08', 'guest'), /host keeps your ₱330/)
  assert.match(cancelNote(paid, '2027-01-09', 'owner'), /return ₱330/)
  assert.match(cancelNote(stay({ paymentSubmittedAt: '2027-01-09T10:00:00' }), '2027-01-09', 'guest'), /must return/)
  assert.equal(cancelNote(stay(), '2027-01-09', 'guest'), '')
})

test('a GCash account needs a name, a mobile number and a QR', () => {
  assert.equal(gcashError({ accountName: 'Ana', number: '0917 123 4567', qrUrl: 'x' }), null)
  assert.equal(gcashError({ accountName: 'Ana', number: '+63 917-123-4567', qrUrl: 'x' }), null)
  assert.match(gcashError({ accountName: ' ', number: '09171234567', qrUrl: 'x' })!, /name/)
  assert.match(gcashError({ accountName: 'Ana', number: '12345', qrUrl: 'x' })!, /11-digit/)
  assert.match(gcashError({ accountName: 'Ana', number: '09171234567', qrUrl: '' })!, /QR/)
})

test('a payment the host denied is not called unpaid', () => {
  const denied = stay({ status: 'CANCELLED', paymentReference: '9012345' })
  assert.match(downpaymentNote(denied, 'guest') ?? '', /Admin was told/)
  assert.match(downpaymentNote(denied, 'owner') ?? '', /9012345/)
  assert.equal(downpaymentNote(stay({ status: 'CANCELLED' }), 'guest'), null)
})
