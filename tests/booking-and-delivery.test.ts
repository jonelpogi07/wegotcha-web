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

test('aNoShowIsReportedOnlyAfterTheStartTime', () => {
  const job = as({ scheduledAt: '2026-12-31T14:00:00' })
  assert.equal(gig.canReportNow(job, Date.parse('2026-12-31T13:59:00+08:00')), false)
  assert.equal(gig.canReportNow(job, Date.parse('2026-12-31T14:00:00+08:00')), true)
  assert.equal(gig.canReportNow(as({ scheduledAt: null }), 0), true)
})

test('theGigsterFeeIsAPercentRoundedUp', () => {
  assert.equal(gig.gigFee(1000), 100)
  assert.equal(gig.gigFee(205, 10), 21)
  assert.equal(gig.gigFee(500, 0), 0)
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

test('a client who is not at the door: wait, then return', () => {
  const at = (minutes: number) => new Date(Date.parse('2027-01-10T10:00:00+08:00') + minutes * 60_000)
  const order = { status: 'PICKED_UP', waitStartedAt: '2027-01-10T10:00:00', waitEndsAt: '2027-01-10T10:15:00' }
  assert.equal(rider.doorStage({ status: 'PICKED_UP' }, at(0)), null)
  assert.equal(rider.doorStage(order, at(14)), 'waiting')
  assert.equal(rider.doorStage(order, at(15)), 'canReturn')
  assert.equal(rider.doorStage({ ...order, returnStartedAt: '2027-01-10T10:16:00' }, at(20)), 'returning')
  assert.equal(rider.doorStage({ ...order, status: 'DELIVERED' }, at(20)), null)
})

test('a rider hands back an order only before they hold money or items', () => {
  assert.equal(rider.riderCanDrop({ status: 'PREPARING' }), true)
  assert.equal(rider.riderCanDrop({ status: 'READY_FOR_PICKUP', riderFeePaidAt: 'x' }), false)
  assert.equal(rider.riderCanDrop({ status: 'PENDING_PAYMENT', paymentSubmittedAt: 'x' }), false)
  assert.equal(rider.riderCanDrop({ status: 'PICKED_UP' }), false)
})

test('the rider sees one main button for the step they are on', () => {
  const now = new Date('2027-01-10T10:20:00+08:00')
  const picked = { status: 'PICKED_UP', waitStartedAt: '2027-01-10T10:00:00', waitEndsAt: '2027-01-10T10:15:00' }
  assert.equal(rider.riderMain({ status: 'PENDING_PAYMENT' }, now), null)
  assert.equal(rider.riderMain({ status: 'PREPARING' }, now), 'go')
  assert.equal(rider.riderMain({ status: 'READY_FOR_PICKUP' }, now), 'code')
  assert.equal(rider.riderMain({ status: 'PICKED_UP' }, now), 'code')
  assert.equal(rider.riderMain({ ...picked, waitEndsAt: '2027-01-10T10:30:00' }, now), 'code')
  assert.equal(rider.riderMain(picked, now), 'return')
  assert.equal(rider.riderMain({ ...picked, returnStartedAt: '2027-01-10T10:16:00' }, now), 'go')
  assert.equal(rider.riderMain({ status: 'DELIVERED' }, now), null)
})

test('hoursWorkedAreANumberFromHalfAnHour', () => {
  assert.equal(gig.parseHours('3'), 3)
  assert.equal(gig.parseHours(' 2,5 '), 2.5)
  for (const bad of ['', 'abc', '0', '0.4', '501', '-2', '3 h']) assert.equal(gig.parseHours(bad), null, bad)
})

test('someoneElseWasHired', () => {
  const app = { id: 1, status: 'PENDING' } as never
  assert.equal(gig.notChosen(app, as({ status: 'IN_PROGRESS', acceptedApplicationId: 2 })), true)
  assert.equal(gig.notChosen(app, as({ status: 'IN_PROGRESS', acceptedApplicationId: 1 })), false)
  assert.equal(gig.notChosen(app, as({ status: 'OPEN', acceptedApplicationId: null })), false)
  assert.equal(gig.notChosen({ id: 1, status: 'CANCELLED' } as never, as({ status: 'COMPLETED', acceptedApplicationId: 2 })), false)
})
