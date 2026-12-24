import assert from 'node:assert/strict'
import { test } from 'node:test'
import { axisTop, buckets, change, earlierRange, monthlyRows, periodRange, publicAreas, totals } from '../src/lib/admin-numbers.ts'

const day = (d: string, more = {}) => ({ day: d, newUsers: 0, gigs: 0, services: 0, orders: 0, stays: 0, value: 0, deliveryFees: 0, feesGc: 0, moneyPhp: 0, ...more })
const numbers = (more = {}) => ({
  from: '2026-12-01', to: '2026-12-24', countFrom: null, days: [], totalUsers: 0, peopleWhoUsedIt: 0, endedWithoutCompleting: 0,
  partners: { stores: 0, services: 0, properties: 0, riders: 0 }, averageRating: null, ratingCount: 0, areas: [], ...more,
})
const now = new Date('2026-12-24T10:00:00+08:00')

test('a month is compared with the same days of the month before', () => {
  const r = periodRange('MONTH', {}, now)
  assert.deepEqual(r, { from: '2026-12-01', to: '2026-12-24' })
  assert.deepEqual(earlierRange('MONTH', r), { from: '2026-11-01', to: '2026-11-24' })
})
test('March 31 is compared with all of February', () => {
  assert.deepEqual(earlierRange('MONTH', { from: '2027-03-01', to: '2027-03-31' }), { from: '2027-02-01', to: '2027-02-28' })
})
test('week, three months, year and custom use the stretch just before', () => {
  assert.deepEqual(periodRange('WEEK', {}, now), { from: '2026-12-21', to: '2026-12-24' })
  assert.deepEqual(earlierRange('WEEK', { from: '2026-12-21', to: '2026-12-24' }), { from: '2026-12-14', to: '2026-12-17' })
  assert.deepEqual(periodRange('QUARTER', {}, now), { from: '2026-09-25', to: '2026-12-24' })
  assert.deepEqual(earlierRange('QUARTER', { from: '2026-09-25', to: '2026-12-24' }), { from: '2026-06-25', to: '2026-09-24' })
  assert.deepEqual(earlierRange('YEAR', { from: '2028-01-01', to: '2028-02-29' }), { from: '2027-01-01', to: '2027-02-28' })
  assert.deepEqual(earlierRange('CUSTOM', { from: '2026-12-05', to: '2026-12-07' }), { from: '2026-12-02', to: '2026-12-04' })
})
test('today is the Manila day', () => {
  assert.equal(periodRange('MONTH', {}, new Date('2026-12-31T17:00:00Z')).from, '2027-01-01')
})
test('all time, an open custom period and one starting before countFrom have no comparison', () => {
  assert.equal(earlierRange('ALL', {}), null)
  assert.equal(earlierRange('CUSTOM', { from: '2026-12-05' }), null)
  assert.equal(earlierRange('MONTH', { from: '2026-12-01', to: '2026-12-24' }, '2026-11-02'), null)
  assert.ok(earlierRange('MONTH', { from: '2026-12-01', to: '2026-12-24' }, '2026-11-01'))
})
test('a percent needs at least 10 before', () => {
  assert.equal(change(3, 1), '+2')
  assert.equal(change(15, 10), '+5 (50%)')
  assert.equal(change(8, 10), '-2 (-20%)')
  assert.equal(change(4, 4), 'No change')
  assert.equal(change(12500, 500), '+12,000 (2,400%)')
})
test('nothing finished gives no success rate', () => {
  assert.equal(totals(numbers()).successRate, null)
  assert.equal(totals(numbers({ days: [day('2026-12-02', { gigs: 2, stays: 1 })], endedWithoutCompleting: 1 })).successRate, 75)
})
test('quiet days are filled with zero and bucket totals equal the period total', () => {
  const days = [day('2026-12-02', { gigs: 2, newUsers: 1 }), day('2026-12-20', { orders: 3, newUsers: 4 })]
  const b = buckets(days, { from: '2026-12-01', to: '2026-12-24' })
  assert.equal(b.length, 24)
  assert.equal(b[0].gigs, 0)
  assert.equal(b[1].label, 'Dec 2')
  const t = totals(numbers({ days }))
  assert.equal(b.reduce((n, x) => n + x.gigs + x.services + x.orders + x.stays, 0), t.completed)
  assert.equal(b.reduce((n, x) => n + x.newUsers, 0), t.newUsers)
})
test('31 days is daily, 32 to 184 days weekly, 185 days monthly', () => {
  assert.equal(buckets([], { from: '2026-12-01', to: '2026-12-31' }).length, 31)
  const weeks = buckets([day('2027-01-01', { gigs: 1 })], { from: '2026-12-01', to: '2027-01-01' })
  assert.equal(weeks.length, 5)
  assert.deepEqual(weeks.map((w) => w.from), ['2026-12-01', '2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28'])
  assert.equal(weeks[4].gigs, 1)
  assert.equal(weeks[4].title, 'Dec 28 to Jan 1')
  assert.equal(buckets([], { from: '2026-07-01', to: '2026-12-31' })[0].title, 'Jul 1 to Jul 5')
  const months = buckets([], { from: '2026-06-30', to: '2026-12-31' })
  assert.equal(months.length, 7)
  assert.equal(months[6].title, 'December 2026')
})
test('the axis ends on a round number whose half is whole', () => {
  assert.deepEqual([0, 1, 3, 7, 11, 95, 101].map(axisTop), [2, 2, 4, 8, 20, 100, 200])
})
test('small areas are added together and Not set yet is left out', () => {
  const area = (barangay: string, users: number, completed = 0) => ({ barangay, city: 'Lipa', users, completed })
  assert.deepEqual(publicAreas([area('Not set yet', 40), area('Sabang', 4, 2), area('Marawoy', 12, 6), area('Lodlod', 3, 1), area('Tambo', 5, 0)]), [
    { barangay: 'Marawoy', city: 'Lipa', users: 12, completed: 6 },
    { barangay: 'Tambo', city: 'Lipa', users: 5, completed: 0 },
    { barangay: 'Other areas', city: '', users: 7, completed: 3 },
  ])
  assert.equal(publicAreas([area('Marawoy', 12)]).length, 1)
  const many = publicAreas(Array.from({ length: 14 }, (_, i) => area(`B${i}`, 10 + i)))
  assert.equal(many.length, 11)
  assert.equal(many.reduce((n, a) => n + a.users, 0), 231)
})
test('monthly rows add up to the same totals', () => {
  const days = [day('2026-11-30', { gigs: 2, value: 100, feesGc: 25 }), day('2026-12-01', { orders: 1, value: 50 }), day('2026-12-09', { stays: 1, moneyPhp: 300 })]
  const rows = monthlyRows(days)
  const t = totals(numbers({ days }))
  assert.deepEqual(rows.map((r) => r.month), ['2026-11', '2026-12'])
  for (const key of ['completed', 'value', 'feesGc', 'moneyPhp'] as const) assert.equal(rows.reduce((n, r) => n + r[key], 0), t[key], key)
})
