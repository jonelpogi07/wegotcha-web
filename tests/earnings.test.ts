import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compareText, earningsLink, entryText, eventText, scheduleGroups, shownKinds, totalsOf, workKindParam, type EarningsEntry, type EarningsKind, type ScheduleEvent } from '../src/lib/earnings.ts'

const kind = (k: EarningsKind['kind'], over: Partial<EarningsKind> = {}): EarningsKind =>
  ({ kind: k, jobs: 1, paid: 100, fees: 10, kept: 90, notDone: 0, toReturn: 0, previousKept: 0, ...over })
const event = (over: Partial<ScheduleEvent> = {}): ScheduleEvent =>
  ({ kind: 'STAY', id: 1, event: 'CHECK_IN', needsAnswer: false, day: '2026-12-25', time: '14:00:00', title: 'Inn', person: 'Ana', detail: 'Deluxe · 2 nights', amount: 2200, prepaid: 0, ...over })
const entry = (over: Partial<EarningsEntry> = {}): EarningsEntry =>
  ({ kind: 'STAY', id: 1, title: 'Inn', person: 'Ana', at: '2026-12-25T10:00:00', paid: 2200, fee: 200, refund: 0, state: 'DONE', hourly: false, ...over })

test('totals cover all work or one kind', () => {
  const kinds = [kind('STAY'), kind('GIG', { paid: 50, fees: 25, kept: 25, toReturn: 5, previousKept: 7 })]
  assert.deepEqual(totalsOf(kinds, null), { jobs: 2, paid: 150, fees: 35, kept: 115, notDone: 0, toReturn: 5, previousKept: 7 })
  assert.equal(totalsOf(kinds, 'GIG').kept, 25)
  assert.equal(totalsOf(kinds, 'STORE').kept, 0)
})

test('a link can open one kind of work; anything else opens all work', () => {
  assert.equal(workKindParam('DELIVERY'), 'DELIVERY')
  for (const bad of [null, undefined, '', 'delivery', 'toString', ['DELIVERY']]) assert.equal(workKindParam(bad), null)
})

test('the kinds shown come from money and from open work, in one fixed order', () => {
  assert.deepEqual(shownKinds([kind('GIG')], [event(), event({ kind: 'STORE' })]), ['STAY', 'STORE', 'GIG'])
  assert.deepEqual(shownKinds([], []), [])
})

test('the change is told in words, and only when there is something to compare', () => {
  assert.equal(compareText(500, 200, { from: '2026-12-01', to: '2026-12-25' }), '₱300 more than the 25 days before')
  assert.equal(compareText(200, 500, { from: '2026-12-25', to: '2026-12-25' }), '₱300 less than the day before')
  assert.equal(compareText(200, 200, { from: '2026-12-24', to: '2026-12-25' }), 'Same as the 2 days before')
  assert.equal(compareText(0, 0, { from: '2026-12-24', to: '2026-12-25' }), null)
  assert.equal(compareText(200, 0, {}), null)
  assert.equal(compareText(500, 200, { from: '2026-12-24', to: '2026-12-31' }, '2026-12-25'), '₱300 more than the 2 days before')
})

test('the schedule puts answers first, then late, now, and each day', () => {
  const groups = scheduleGroups([
    event({ needsAnswer: true, event: 'STAY_REQUEST' }), event({ id: 2, day: null }), event({ id: 3, day: '2026-12-20' }),
    event({ id: 4 }), event({ id: 5, day: '2026-12-26' }), event({ id: 6, day: '2027-01-02' }), event({ id: 7, day: '2027-01-02' }),
  ], '2026-12-25')
  assert.deepEqual(groups.map((g) => [g.title, g.events.length]),
    [['Needs your answer', 1], ['Past its date', 1], ['Now', 1], ['Today', 1], ['Tomorrow', 1], ['Sat, Jan 2', 2]])
})

test('an event says what happens, when, and what is left to pay', () => {
  assert.deepEqual(eventText(event({ prepaid: 660 })), { label: 'Check-in', when: '2:00 PM', money: '₱1,540 left to pay' })
  assert.equal(eventText(event({ event: 'CHECK_OUT' })).money, null)
  assert.equal(eventText(event({ needsAnswer: true, event: 'STAY_REQUEST', time: null })).when, 'Fri, Dec 25')
  assert.equal(eventText(event({ kind: 'GIG', event: 'JOB_BOOKED', day: null, time: null })).when, 'No set date')
  assert.equal(eventText(event({ kind: 'STORE', event: 'ORDER_PREPARING', day: null, time: null })).when, null)
  assert.equal(eventText(event({ event: 'DOWNPAYMENT_CHECK', amount: 660 })).money, '₱660 downpayment')
  assert.equal(eventText(event({ event: 'SOMETHING_NEW' })).label, 'Something new')
})

test('a ledger row says what was kept, and marks work that did not finish', () => {
  assert.deepEqual(entryText(entry()), { kept: '₱2,000', how: '₱2,200 earned · 200 GigCoin fee', note: null })
  assert.equal(entryText(entry({ fee: 0 })).how, '₱2,200 earned · no fee')
  assert.match(entryText(entry({ hourly: true })).how!, /hourly rate/)
  assert.deepEqual(entryText(entry({ state: 'CANCELLED', paid: 0, fee: 0 })), { kept: '₱0', how: null, note: 'Cancelled' })
  assert.equal(entryText(entry({ state: 'REFUND_DUE', paid: 0, fee: 0, refund: 660 })).note, 'Return ₱660 to the guest')
  assert.equal(entryText(entry({ state: 'DOWNPAYMENT_KEPT', paid: 660, fee: 0 })).note, 'Downpayment kept')
  assert.match(entryText(entry({ state: 'DISPUTED', paid: 0, fee: 0 })).note!, /admin/)
})

test('each row opens the work it is about', () => {
  assert.equal(earningsLink('STAY', 3), '/explore?tab=properties&pill=incoming')
  assert.equal(earningsLink('STORE', 3), '/orders/3')
  assert.equal(earningsLink('DELIVERY', 3), '/orders/3')
  assert.equal(earningsLink('SERVICE', 3), '/jobs/3')
  assert.equal(earningsLink('GIG', 3), '/jobs/3')
})
