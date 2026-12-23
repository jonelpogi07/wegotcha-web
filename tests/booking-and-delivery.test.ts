import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as gig from '../src/lib/service-booking.ts'
import * as rider from '../src/lib/rider-order.ts'
import * as chat from '../src/lib/chat-poll.ts'

const as = (o: Record<string, unknown>) => o as never
const service = { id: 7, status: 'OPEN', sourceType: 'SERVICE', targetProviderId: 3, visibility: 'DIRECT' }

test('codStoreGetsTheTotalWithoutTheDeliveryFee', () => {
  assert.equal(rider.storeReceives({ paymentMethod: 'COD', totalPayable: 94, deliveryFee: 39 }), 55)
  assert.equal(rider.storeReceives({ paymentMethod: 'ONLINE_PAYMENT', totalPayable: 94, deliveryFee: 39 }), 94)
})

test('pickupOpensWhenTheDeliveryFeeIsPaidOrReported', () => {
  const o = { paymentMethod: 'ONLINE_PAYMENT', riderFeePaidAt: null, riderFeeReportedAt: null }
  assert.equal(rider.pickupReady(o), false)
  assert.equal(rider.pickupReady({ ...o, riderFeePaidAt: 'x' }), true)
  assert.equal(rider.pickupReady({ ...o, riderFeeReportedAt: 'x' }), true)
  assert.equal(rider.pickupReady({ ...o, paymentMethod: 'COD' }), true)
})

test('anOrderStopsMovingOnceTheRiderHandsItOver', () => {
  const o = { rider: { id: 1 }, status: 'PICKED_UP', riderDeliveredAt: null as string | null }
  assert.equal(rider.isMoving(o), true)
  assert.equal(rider.isMoving({ ...o, riderDeliveredAt: '2026-12-23T10:00:00' }), false)
  assert.equal(rider.isMoving({ ...o, rider: null }), false)
  assert.equal(rider.isMoving({ ...o, status: 'DELIVERED' }), false)
})

test('aGigWaitsForTheCodeUntilArrival', () => {
  assert.equal(gig.awaitingArrival({ status: 'IN_PROGRESS' }), true)
  assert.equal(gig.awaitingArrival({ status: 'IN_PROGRESS', arrivedAt: '2026-12-23T10:00:00' }), false)
  assert.equal(gig.awaitingArrival({ status: 'CANCELLED' }), false)
})

test('declinedBookingSaysSo', () => {
  assert.equal(gig.declinedLine(as({ ...service, status: 'CANCELLED', declinedAt: 'x' })), 'The provider declined.')
  assert.equal(gig.declinedLine(as({ targetGigsterId: 4, status: 'CANCELLED', declinedAt: 'x' })), 'The gigster declined.')
})

test('bookingLinePerViewer', () => {
  assert.equal(gig.bookingLine(as(service), false), 'Waiting for the provider to accept')
  assert.equal(gig.bookingLine(as(service), true), 'Waiting for your answer')
  assert.equal(gig.bookingLine(as({ ...service, sourceType: 'STANDARD', targetProviderId: null, targetGigsterId: 4 }), false), 'Waiting for the gigster to accept')
  assert.equal(gig.bookingLine(as({ ...service, status: 'IN_PROGRESS' }), false), 'Accepted')
  assert.equal(gig.bookingLine(as({ ...service, status: 'COMPLETED' }), true), 'Completed')
  assert.equal(gig.bookingLine(as({ ...service, status: 'CANCELLED' }), true), 'Cancelled')
  assert.equal(gig.bookingLine(as({ ...service, status: 'CANCELLED', declinedAt: 'x' }), false), 'Declined')
})

test('aCancelledGigNeverShowsAnOpenApplication', () => {
  for (const s of ['INVITED', 'PENDING', 'SCREENING', 'OFFERED']) assert.equal(gig.shownStatus(s as never, 'CANCELLED'), 'CANCELLED')
  assert.equal(gig.shownStatus('ACCEPTED', 'CANCELLED'), 'ACCEPTED')
  assert.equal(gig.shownStatus('REJECTED', 'CANCELLED'), 'REJECTED')
  assert.equal(gig.shownStatus('INVITED', 'OPEN'), 'INVITED')
})

test('noShowNotePromisesOnlyWhatTheServerPays', () => {
  const start = 'Reporting starts a 24-hour appeal window.'
  assert.equal(gig.noShowRefundNote(as({ ...service, status: 'IN_PROGRESS' })), `${start} Booking is free, so there is nothing to refund.`)
  assert.equal(gig.noShowRefundNote(as({ status: 'IN_PROGRESS', screeningFeePaid: 25 })), `${start} If the no-show is confirmed, 25 GigCoins will be refunded to your balance.`)
  assert.equal(gig.noShowRefundNote(as({ status: 'IN_PROGRESS', screeningFeePaid: 0 })), `${start} Posting this gig was free, so there is nothing to refund.`)
  assert.equal(gig.noShowRefundNote(as({ status: 'IN_PROGRESS' })), `${start} If the no-show is confirmed, 1 GigCoin will be refunded to your balance.`)
})

test('chatPollGoesBackToTheFirstOwnUnreadMessage', () => {
  const m = (id: number, senderId: number, readAt: string | null) => as({ id, senderId, readAt })
  assert.equal(chat.pollFrom([m(1, 5, 'x'), m(2, 5, null), m(3, 9, null)], 3, 5), 1)
  assert.equal(chat.pollFrom([m(1, 5, 'x'), m(3, 9, null)], 3, 5), 3)
  assert.equal(chat.pollFrom([], undefined, 5), undefined)
  // The server sends at most 200 newer messages: never go back so far that new ones are cut off.
  const long = Array.from({ length: 300 }, (_, i) => m(i + 1, 5, null))
  assert.equal(chat.pollFrom(long, 300, 5), 200)
})

test('mergeChatReplacesReadMessagesAndKeepsOrder', () => {
  const m = (id: number, readAt: string | null) => as({ id, senderId: 5, readAt }) as { id: number; readAt: string | null }
  assert.deepEqual(chat.mergeChat([m(1, null), m(2, null)] as never, [m(1, 'x'), m(3, null)] as never).map((x) => [x.id, x.readAt]), [[1, 'x'], [2, null], [3, null]])
})

test('onlyOrdinaryGigsNeedTheHiringFee', () => {
  assert.equal(gig.needsHiringFee({ sourceType: 'STANDARD' }), true)
  assert.equal(gig.needsHiringFee({}), true)
  assert.equal(gig.needsHiringFee({ sourceType: 'SERVICE' }), false)
  assert.equal(gig.needsHiringFee({ sourceType: 'MERCHANT' }), false)
})
