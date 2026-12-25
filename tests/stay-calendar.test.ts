import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addDays, cleanPick, dayState, monthDays, nightsBetween, pickDay, rangeIsFree, shiftMonth } from '../src/lib/stay-calendar.ts'

const today = '2027-01-05'
const booked = new Set(['2027-01-12', '2027-01-13', '2027-01-14'])
const at = (checkIn = '', checkOut = '') => ({ checkIn, checkOut, booked, today })

test('a month starts on the right weekday and has every day', () => {
  const jan = monthDays('2027-01') // 1 January 2027 is a Friday
  assert.deepEqual(jan.slice(0, 6), [null, null, null, null, null, '2027-01-01'])
  assert.equal(jan.filter(Boolean).length, 31)
  assert.equal(jan.length % 7, 0)
  assert.equal(monthDays('2028-02').filter(Boolean).length, 29)
})

test('days and months step over year ends', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(shiftMonth('2026-12', 1), '2027-01')
  assert.equal(shiftMonth('2027-01', -1), '2026-12')
  assert.equal(nightsBetween('2026-12-30', '2027-01-02'), 3)
})

test('past and booked days cannot be tapped', () => {
  assert.equal(dayState('2027-01-04', at()), 'off')
  assert.equal(dayState('2027-01-12', at()), 'booked')
  assert.equal(dayState('2027-01-05', at()), 'free')
  assert.equal(pickDay('2027-01-04', at()), null)
  assert.equal(pickDay('2027-01-12', at()), null)
})

test('first tap is check-in, second is check-out, third starts over', () => {
  assert.deepEqual(pickDay('2027-01-07', at()), { checkIn: '2027-01-07', checkOut: '' })
  assert.deepEqual(pickDay('2027-01-09', at('2027-01-07')), { checkIn: '2027-01-07', checkOut: '2027-01-09' })
  assert.deepEqual(pickDay('2027-01-08', at('2027-01-07', '2027-01-09')), { checkIn: '2027-01-08', checkOut: '' })
})

test('a guest may leave on the first booked night, and arrive the day the last guest leaves', () => {
  assert.equal(dayState('2027-01-12', at('2027-01-10')), 'free')
  assert.deepEqual(pickDay('2027-01-12', at('2027-01-10')), { checkIn: '2027-01-10', checkOut: '2027-01-12' })
  assert.deepEqual(pickDay('2027-01-15', at()), { checkIn: '2027-01-15', checkOut: '' })
})

test('the chosen check-out day keeps its highlight even when the next guest arrives that day', () => {
  assert.equal(dayState('2027-01-12', at('2027-01-10', '2027-01-12')), 'free')
  assert.equal(dayState('2027-01-13', at('2027-01-10', '2027-01-12')), 'booked')
})

test('a stay never crosses a booked night: a free day after it starts a new stay', () => {
  assert.equal(dayState('2027-01-13', at('2027-01-10')), 'booked')
  assert.deepEqual(pickDay('2027-01-16', at('2027-01-10')), { checkIn: '2027-01-16', checkOut: '' })
  assert.equal(rangeIsFree('2027-01-10', '2027-01-16', booked), false)
  assert.equal(rangeIsFree('2027-01-10', '2027-01-12', booked), true)
})

test('an earlier day, or the same day again, moves the check-in', () => {
  assert.deepEqual(pickDay('2027-01-06', at('2027-01-07')), { checkIn: '2027-01-06', checkOut: '' })
  assert.deepEqual(pickDay('2027-01-07', at('2027-01-07')), { checkIn: '2027-01-07', checkOut: '' })
})

test('at most 30 nights, and check-in at most 365 days ahead', () => {
  const open = { checkIn: '2027-02-01', checkOut: '', booked: new Set<string>(), today }
  assert.equal(pickDay('2027-03-03', open)?.checkOut, '2027-03-03')
  assert.deepEqual(pickDay('2027-03-04', open), { checkIn: '2027-03-04', checkOut: '' })
  assert.equal(dayState(addDays(today, 365), at()), 'free')
  assert.equal(dayState(addDays(today, 366), at()), 'off')
  assert.equal(dayState(addDays(today, 370), { ...open, checkIn: addDays(today, 365) }), 'free')
})

test('dates from a link are kept only when they form a stay', () => {
  const none = { checkIn: '', checkOut: '' }
  assert.deepEqual(cleanPick('2027-01-10', '2027-01-12', today), { checkIn: '2027-01-10', checkOut: '2027-01-12' })
  assert.deepEqual(cleanPick('2027-01-10', undefined, today), { checkIn: '2027-01-10', checkOut: '' })
  assert.deepEqual(cleanPick('2027-01-10', '2027-01-09', today), { checkIn: '2027-01-10', checkOut: '' })
  assert.deepEqual(cleanPick('2027-01-10', '2027-05-01', today), { checkIn: '2027-01-10', checkOut: '' })
  for (const bad of ['', 'abc', '2027-13-45', '2027-02-30', '2027-01-01', '2029-01-01', null]) assert.deepEqual(cleanPick(bad, '2027-01-12', today), none)
})
