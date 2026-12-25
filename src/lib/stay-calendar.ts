/** Date rules of the stay calendar. Days are "YYYY-MM-DD" in Manila time; nights are [checkIn, checkOut). */

// Same limits as the server's StayBookingService.
const MAX_NIGHTS = 30
export const MAX_ADVANCE_DAYS = 365

export type StayPick = { checkIn: string; checkOut: string }
export type StayCalendarState = StayPick & { booked: ReadonlySet<string>; today: string }

const DAY_MS = 86_400_000
const utc = (day: string) => Date.parse(`${day}T00:00:00Z`)

export const addDays = (day: string, n: number) => new Date(utc(day) + n * DAY_MS).toISOString().slice(0, 10)
export const nightsBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / DAY_MS)

export function shiftMonth(month: string, n: number) {
  const [y, m] = month.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7)
}

/** The month's days in rows of 7 from Sunday; null fills the empty places. */
export function monthDays(month: string): (string | null)[] {
  const first = `${month}-01`
  const blanks = new Date(utc(first)).getUTCDay()
  const count = nightsBetween(first, `${shiftMonth(month, 1)}-01`)
  const cells = Math.ceil((blanks + count) / 7) * 7
  return Array.from({ length: cells }, (_, i) => (i < blanks || i >= blanks + count ? null : addDays(first, i - blanks)))
}

export function rangeIsFree(checkIn: string, checkOut: string, booked: ReadonlySet<string>) {
  for (let night = checkIn; night < checkOut; night = addDays(night, 1)) if (booked.has(night)) return false
  return true
}

/** What a tap on `day` does; null when it cannot be tapped. A day that cannot end the stay starts a new one. */
export function pickDay(day: string, { checkIn, checkOut, booked, today }: StayCalendarState): StayPick | null {
  const endsStay = checkIn && !checkOut && day > checkIn && nightsBetween(checkIn, day) <= MAX_NIGHTS && rangeIsFree(checkIn, day, booked)
  if (endsStay) return { checkIn, checkOut: day }
  if (day < today || day > addDays(today, MAX_ADVANCE_DAYS) || booked.has(day)) return null
  return { checkIn: day, checkOut: '' }
}

export function dayState(day: string, state: StayCalendarState): 'free' | 'booked' | 'off' {
  // The check-out day is not a night of this stay, so the next guest's booking must not cross it out.
  if (day === state.checkOut || pickDay(day, state)) return 'free'
  return day >= state.today && state.booked.has(day) ? 'booked' : 'off'
}

const isDay = (s: string | null | undefined): s is string => {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const ms = utc(s)
  return !Number.isNaN(ms) && new Date(ms).toISOString().startsWith(s)
}

/** Dates that came from a link: anything that is not a bookable stay is dropped. */
export function cleanPick(checkIn: string | null | undefined, checkOut: string | null | undefined, today: string): StayPick {
  if (!isDay(checkIn) || checkIn < today || checkIn > addDays(today, MAX_ADVANCE_DAYS)) return { checkIn: '', checkOut: '' }
  const ends = isDay(checkOut) && checkOut > checkIn && nightsBetween(checkIn, checkOut) <= MAX_NIGHTS
  return { checkIn, checkOut: ends ? checkOut : '' }
}
