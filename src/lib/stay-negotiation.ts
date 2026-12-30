/** Who must answer a pending stay request. No `@/` imports: node --test cannot resolve the alias. */

export const STAY_MAX_ROUNDS = 5

interface NegotiableStay {
  status: string
  counterParty?: 'OWNER' | 'GUEST' | null
}

/** The viewer's side owes a reply: owner on a fresh or guest-countered request, guest on an owner counter. */
export function stayAwaitingMe(stay: NegotiableStay, side: 'guest' | 'owner'): boolean {
  if (stay.status !== 'PENDING') return false
  return side === 'owner' ? stay.counterParty !== 'OWNER' : stay.counterParty === 'OWNER'
}

interface CheckIn { checkIn: string; property?: { checkInTime?: string | null } }

/** The guest can say the host is not there from the check-in time (2 PM when the place set none). Same rule as the server. */
export function checkInOpen(stay: CheckIn, now = Date.now()): boolean {
  return now >= Date.parse(`${stay.checkIn}T${(stay.property?.checkInTime ?? '14:00').slice(0, 5)}:00+08:00`)
}

/** The host can mark a no-show six hours after that. */
export function noShowOpen(stay: CheckIn, now = Date.now()): boolean {
  return checkInOpen(stay, now - 6 * 3_600_000)
}
