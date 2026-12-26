// Rules and words of the Earnings & schedule page. Same file in the website and the app.
import { t } from './t.ts'
import { formatPeso } from './rider-order.ts'

export type WorkKind = 'STAY' | 'STORE' | 'DELIVERY' | 'SERVICE' | 'GIG'
export interface EarningsKind { kind: WorkKind; jobs: number; paid: number; fees: number; kept: number; notDone: number; toReturn: number; previousKept: number }
export interface EarningsDTO { from: string | null; to: string | null; compared: boolean; kinds: EarningsKind[] }
export interface EarningsEntry {
  kind: WorkKind; id: number; title: string; person: string; at: string; paid: number; fee: number; refund: number
  state: 'DONE' | 'DOWNPAYMENT_KEPT' | 'REFUND_DUE' | 'DISPUTED' | 'CANCELLED' | 'NO_SHOW'; hourly: boolean
}
export interface ScheduleEvent {
  kind: WorkKind; id: number; event: string; needsAnswer: boolean; day: string | null; time: string | null
  title: string; person: string; detail: string | null; amount: number; prepaid: number
}
export interface EarningsPeriod { from?: string; to?: string }

export const WORK_KINDS: readonly WorkKind[] = ['STAY', 'STORE', 'DELIVERY', 'SERVICE', 'GIG']
export const WORK_KIND_LABELS: Record<WorkKind, string> = { STAY: t('Stays'), STORE: t('Store'), DELIVERY: t('Deliveries'), SERVICE: t('Services'), GIG: t('Gigs') }

/** The kind of work a link asks for, such as /profile/earnings?kind=DELIVERY. */
export function workKindParam(value: unknown): WorkKind | null {
  return typeof value === 'string' && Object.hasOwn(WORK_KIND_LABELS, value) ? value as WorkKind : null
}

const EVENT_LABELS: Record<string, string> = {
  STAY_REQUEST: t('Stay request'), STAY_WAIT: t('Waiting for the guest to answer'), DOWNPAYMENT_CHECK: t('Check the downpayment'),
  DOWNPAYMENT_WAIT: t('Waiting for the downpayment'), CHECK_IN: t('Check-in'), CHECK_OUT: t('Check-out'),
  ORDER_PENDING_MERCHANT: t('New order'), ORDER_PAYMENT_CHECK: t('Check the payment'), ORDER_SEARCHING_RIDER: t('Finding a rider'),
  ORDER_PENDING_PAYMENT: t('Waiting for payment'), ORDER_PREPARING: t('Prepare the order'), ORDER_READY_FOR_PICKUP: t('Waiting for the rider'), ORDER_PICKED_UP: t('On the way to the customer'),
  DELIVERY_PENDING_PAYMENT: t('Waiting for payment'), DELIVERY_PREPARING: t('Store is preparing'), DELIVERY_READY_FOR_PICKUP: t('Pick up the order'), DELIVERY_PICKED_UP: t('Deliver the order'),
  JOB_REQUEST: t('Work request'), JOB_WAIT: t('Waiting for the client to answer'), JOB_BOOKED: t('Booked'),
}

export function totalsOf(kinds: EarningsKind[], only: WorkKind | null) {
  const sum = { jobs: 0, paid: 0, fees: 0, kept: 0, notDone: 0, toReturn: 0, previousKept: 0 }
  for (const k of kinds) {
    if (only && k.kind !== only) continue
    for (const key of Object.keys(sum) as (keyof typeof sum)[]) sum[key] += k[key]
  }
  return sum
}

/** Only the kinds of work this person does, always in the same order. */
export function shownKinds(kinds: EarningsKind[], events: ScheduleEvent[]): WorkKind[] {
  return WORK_KINDS.filter((k) => kinds.some((x) => x.kind === k) || events.some((e) => e.kind === k))
}

const dayNumber = (day: string) => Date.parse(`${day}T00:00:00Z`) / 86_400_000
const dayText = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' })

/** Null when there is nothing to compare: no money in either period, or a period without a start and end. Days after today do not count. */
export function compareText(kept: number, previous: number, { from, to }: EarningsPeriod, today = '9999-12-31'): string | null {
  if (!from || !to || (kept === 0 && previous === 0)) return null
  const days = dayNumber(to < today ? to : today) - dayNumber(from) + 1
  const before = days === 1 ? t('the day before') : t('the {0} days before', days)
  if (kept === previous) return t('Same as {0}', before)
  return t('{0} {1} than {2}', formatPeso(Math.abs(kept - previous)), kept > previous ? t('more') : t('less'), before)
}

/** The server already sorts by day; this only adds the headings. `today` is a Manila YYYY-MM-DD. */
export function scheduleGroups(events: ScheduleEvent[], today: string): { title: string; events: ScheduleEvent[] }[] {
  const groups = new Map<string, ScheduleEvent[]>([[t('Needs your answer'), []], [t('Past its date'), []], [t('Now'), []]])
  for (const e of events) {
    const title = e.needsAnswer ? t('Needs your answer')
      : !e.day ? t('Now')
      : e.day < today ? t('Past its date')
      : e.day === today ? t('Today')
      : dayNumber(e.day) - dayNumber(today) === 1 ? t('Tomorrow') : dayText(e.day)
    groups.set(title, [...(groups.get(title) ?? []), e])
  }
  return [...groups].filter(([, list]) => list.length > 0).map(([title, list]) => ({ title, events: list }))
}

export function eventText(e: ScheduleEvent): { label: string; when: string | null; money: string | null } {
  const plain = e.event.replaceAll('_', ' ').toLowerCase()
  const clock = e.time ? new Date(`2000-01-01T${e.time.slice(0, 5)}:00Z`).toLocaleTimeString('en-US', { timeZone: 'UTC', hour: 'numeric', minute: '2-digit' }) : null
  const job = e.kind === 'SERVICE' || e.kind === 'GIG'
  // Things to answer are not under a day heading, so they carry their own date.
  const day = e.day && e.needsAnswer ? dayText(e.day) : null
  return {
    label: EVENT_LABELS[e.event] ?? plain[0].toUpperCase() + plain.slice(1),
    when: [day, clock].filter(Boolean).join(', ') || (job && !e.day ? t('No set date') : null),
    money: e.event === 'CHECK_OUT' ? null : e.event.startsWith('DOWNPAYMENT_') ? `${formatPeso(e.amount)} downpayment` : e.prepaid > 0 ? t('{0} left to pay', formatPeso(Math.max(e.amount - e.prepaid, 0))) : formatPeso(e.amount),
  }
}

export function entryText(e: EarningsEntry): { kept: string; how: string | null; note: string | null } {
  const note = {
    DONE: null, DOWNPAYMENT_KEPT: t('Downpayment kept'), REFUND_DUE: t('Return {0} to the guest', formatPeso(e.refund)),
    DISPUTED: t('Payment not confirmed, admin is checking'), CANCELLED: t('Cancelled'), NO_SHOW: t('Guest did not come'),
  }[e.state]
  const how = [`${formatPeso(e.paid)} earned`, e.fee > 0 ? t('{0} GigCoin fee', e.fee) : t('no fee'), e.hourly ? t('hourly rate counted once') : null]
  return { kept: formatPeso(e.paid - e.fee), how: e.paid > 0 ? how.filter(Boolean).join(' · ') : null, note }
}

/** Stays have no page of their own, so they open the host's list of bookings. */
export function earningsLink(kind: WorkKind, id: number): string {
  if (kind === 'STAY') return '/explore?tab=properties&pill=incoming'
  return kind === 'STORE' || kind === 'DELIVERY' ? `/orders/${id}` : `/jobs/${id}`
}
