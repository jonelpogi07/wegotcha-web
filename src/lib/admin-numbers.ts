import type { AdminNumbersDTO } from '@/types'
import { manilaDateKey } from './date-time.ts'
import { presetToDayRange, type DayRange } from './date-range-presets.ts'

export type NumbersPeriod = 'WEEK' | 'MONTH' | 'QUARTER' | 'YEAR' | 'ALL' | 'CUSTOM'

export const PERIOD_LABELS: Record<NumbersPeriod, string> = {
  WEEK: 'This week',
  MONTH: 'This month',
  QUARTER: 'Last 3 months',
  YEAR: 'This year',
  ALL: 'All time',
  CUSTOM: 'Choose dates',
}

type Day = AdminNumbersDTO['days'][number]
type Area = AdminNumbersDTO['areas'][number]

const DAY_MS = 86_400_000
const ms = (day: string) => Date.parse(`${day}T00:00:00Z`)
const iso = (time: number) => new Date(time).toISOString().slice(0, 10)
const addDays = (day: string, n: number) => iso(ms(day) + n * DAY_MS)
const daysBetween = (from: string, to: string) => Math.round((ms(to) - ms(from)) / DAY_MS) + 1

/** The same date n months earlier; a day that month does not have becomes its last day. */
function monthsBack(day: string, n: number) {
  const [y, m, d] = day.split('-').map(Number)
  const last = new Date(Date.UTC(y, m - n, 0)).getUTCDate()
  return iso(Date.UTC(y, m - 1 - n, Math.min(d, last)))
}

/** Inclusive Manila days; an empty side is open. */
export function periodRange(period: NumbersPeriod, custom: DayRange, now: Date): DayRange {
  switch (period) {
    case 'WEEK': return presetToDayRange('THIS_WEEK', {}, now)
    case 'MONTH': return presetToDayRange('THIS_MONTH', {}, now)
    case 'YEAR': return presetToDayRange('THIS_YEAR', {}, now)
    case 'QUARTER': {
      const today = manilaDateKey(now)!
      return { from: addDays(monthsBack(today, 3), 1), to: today }
    }
    case 'ALL': return {}
    case 'CUSTOM': return custom
  }
}

/** The same stretch of the period before, or null when there is nothing fair to compare with. */
export function earlierRange(period: NumbersPeriod, range: DayRange, countFrom?: string | null): Required<DayRange> | null {
  if (period === 'ALL' || !range.from || !range.to) return null
  const { from, to } = range
  let earlier: Required<DayRange>
  if (period === 'MONTH') earlier = { from: monthsBack(from, 1), to: monthsBack(to, 1) }
  else if (period === 'YEAR') earlier = { from: monthsBack(from, 12), to: monthsBack(to, 12) }
  else if (period === 'QUARTER') earlier = { from: addDays(monthsBack(addDays(from, -1), 3), 1), to: addDays(from, -1) }
  else {
    const back = period === 'WEEK' ? 7 : daysBetween(from, to)
    earlier = { from: addDays(from, -back), to: addDays(to, -back) }
  }
  return countFrom && earlier.from < countFrom ? null : earlier
}

const completedOn = (day: Pick<Day, 'gigs' | 'services' | 'orders' | 'stays'>) => day.gigs + day.services + day.orders + day.stays

export type NumbersTotals = ReturnType<typeof totals>

export function totals(numbers: AdminNumbersDTO) {
  const sum = (value: (day: Day) => number) => numbers.days.reduce((total, day) => total + value(day), 0)
  const completed = sum(completedOn)
  const ended = completed + numbers.endedWithoutCompleting
  return {
    newUsers: sum((d) => d.newUsers),
    gigs: sum((d) => d.gigs),
    services: sum((d) => d.services),
    orders: sum((d) => d.orders),
    stays: sum((d) => d.stays),
    completed,
    value: sum((d) => d.value),
    deliveryFees: sum((d) => d.deliveryFees),
    feesGc: sum((d) => d.feesGc),
    moneyPhp: sum((d) => d.moneyPhp),
    /** Percent, or null when nothing ended. */
    successRate: ended === 0 ? null : Math.round((completed / ended) * 100),
  }
}

export const formatCount = (n: number) => Math.round(n).toLocaleString('en-US')

/** A percent from a tiny number misleads, so it is added only when the earlier figure is at least 10. */
export function change(now: number, before: number): string {
  const difference = Math.round(now) - Math.round(before)
  if (difference === 0) return 'No change'
  const text = `${difference > 0 ? '+' : ''}${formatCount(difference)}`
  return before >= 10 ? `${text} (${formatCount((difference / before) * 100)}%)` : text
}

const show = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(ms(day))
const monthDay = (day: string) => show(day, { month: 'short', day: 'numeric' })
export const formatDay = (day: string) => show(day, { month: 'short', day: 'numeric', year: 'numeric' })

export type Bucket = { label: string; title: string; from: string; gigs: number; services: number; orders: number; stays: number; newUsers: number }

/** One bar per day up to 31 days, per week (from Monday) up to 184 days, then per month. Quiet ones stay as zero. */
export function buckets(days: Day[], range: Required<DayRange>): Bucket[] {
  const length = daysBetween(range.from, range.to)
  const list: (Bucket & { to: string })[] = []
  for (let from = range.from; from <= range.to;) {
    let to = from
    if (length > 184) to = iso(Date.UTC(Number(from.slice(0, 4)), Number(from.slice(5, 7)), 0))
    else if (length > 31) to = addDays(from, 7 - (new Date(ms(from)).getUTCDay() || 7))
    if (to > range.to) to = range.to
    const title = length > 184
      ? show(from, { month: 'long', year: 'numeric' })
      : from === to ? monthDay(from) : `${monthDay(from)} to ${monthDay(to)}`
    list.push({ label: length > 184 ? show(from, { month: 'short', year: '2-digit' }) : monthDay(from), title, from, to, gigs: 0, services: 0, orders: 0, stays: 0, newUsers: 0 })
    from = addDays(to, 1)
  }
  for (const day of days) {
    const bucket = list.find((b) => day.day >= b.from && day.day <= b.to)
    if (!bucket) continue
    bucket.gigs += day.gigs
    bucket.services += day.services
    bucket.orders += day.orders
    bucket.stays += day.stays
    bucket.newUsers += day.newUsers
  }
  return list
}

/** Top of a chart's axis: a round number whose half is still whole. */
export function axisTop(most: number): number {
  for (let ten = 1; ; ten *= 10) {
    for (const step of [2, 4, 6, 8, 10]) if (step * ten >= most) return step * ten
  }
}

/** For outsiders: areas with fewer than 5 users, or past the first 10, are added together so nobody can be picked out. */
export function publicAreas(areas: Area[]): Area[] {
  const known = areas.filter((a) => a.barangay !== 'Not set yet').sort((a, b) => b.users - a.users || b.completed - a.completed)
  const shown = known.filter((a) => a.users >= 5).slice(0, 10)
  const rest = known.filter((a) => !shown.includes(a))
  if (rest.length === 0) return shown
  const add = (key: 'users' | 'completed') => rest.reduce((total, a) => total + a[key], 0)
  return [...shown, { barangay: 'Other areas', city: '', users: add('users'), completed: add('completed') }]
}

export function monthlyRows(days: Day[]) {
  const months = new Map<string, Omit<Day, 'day'> & { month: string; completed: number }>()
  for (const { day, ...figures } of days) {
    const month = day.slice(0, 7)
    const row = months.get(month) ?? { month, completed: 0, newUsers: 0, gigs: 0, services: 0, orders: 0, stays: 0, value: 0, deliveryFees: 0, feesGc: 0, moneyPhp: 0 }
    for (const key of Object.keys(figures) as (keyof typeof figures)[]) row[key] += figures[key]
    row.completed += completedOn(figures)
    months.set(month, row)
  }
  return [...months.values()].sort((a, b) => a.month.localeCompare(b.month))
}

/** One written meaning per figure, used on the screen and in the PDF. */
export const MEANINGS = {
  'New users': 'Accounts created in the period. Admins are left out.',
  'Total users': 'Accounts open today that were created up to the end of the period. Admins, closed accounts and accounts made before the Count from date are left out.',
  'People who used it': 'Different users who posted a gig, applied, ordered or booked a stay in the period.',
  Completed: 'Gigs and service bookings completed, orders delivered and stays completed in the period.',
  'Success rate': 'Completed work, out of everything that ended in the period. The rest was cancelled, declined or timed out. Open work is not counted.',
  'Value done': 'Peso value of completed work: gig and service prices, order items and stay prices. Service fees and delivery fees are left out. An hourly gig counts its agreed rate once.',
  'Delivery fees': 'Delivery fees of delivered orders. Shown apart because riders keep this money.',
  'Fees earned': 'GigCoins taken from earners as service fees when work was completed. GigCoins are not pesos: some are free welcome coins.',
  'Money received': 'Peso amount of approved top-ups, by approval date. This is the only cash figure.',
  Partners: 'Approved and active stores, services, properties and riders today.',
  'Average rating': 'Average of the reviews given in the period.',
  'Top barangays': 'All users who live there, and work completed there in the period.',
} as const

export type Figure = keyof typeof MEANINGS
