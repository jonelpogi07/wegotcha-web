/** Venue pin copy and rules. No `@/` imports: node --test cannot resolve the alias. */

import { t } from './t.ts'
export type VenueKind = 'gig' | 'service' | 'gigster' | 'delivery'

export const VENUE_COPY: Record<VenueKind, { title: string; help: string }> = {
  gig: { title: t('Where will the work happen?'), help: t('Only the gigster you hire will see this pin.') },
  service: { title: t('Where should the service happen?'), help: t('The provider goes to this place.') },
  gigster: { title: t('Where will the gig happen?'), help: t('The gigster goes to this place.') },
  delivery: { title: t('Where should we deliver?'), help: t('The driver brings the order here.') },
}

type Place = { lat: number; lng: number; label?: string | null }

/**
 * The venue a choice stands for. Undefined means "not chosen yet": picking another place
 * without dropping a pin must not read as "no fixed place".
 */
export function venueFor<P extends Place>(source: 'home' | 'custom' | 'none', homePin: P | null, customPin: P | null): P | null | undefined {
  if (source === 'home') return homePin
  if (source === 'custom') return customPin ?? undefined
  return null
}

/** Venue fields for a gig edit: nothing unless the poster deliberately changed the place. */
export function venueEditFields(
  touched: boolean,
  venue: Place | null | undefined,
): { locationLat?: number; locationLng?: number; noVenue?: true } {
  if (!touched || venue === undefined) return {}
  return venue ? { locationLat: venue.lat, locationLng: venue.lng } : { noVenue: true }
}

/** One line under the choice buttons while the home pin is the chosen place. */
export function venueReminder(kind: VenueKind, usingHome: boolean): string | null {
  if (!usingHome) return null
  if (kind === 'delivery') return t('Delivering to your home pin. Change it if this order goes somewhere else.')
  if (kind === 'service') return t('Booking at your home pin. Change it if the service happens somewhere else.')
  return null
}

/** Offer to keep the chosen place as the home pin only when the account has none. */
export function shouldSaveHomePin(input: { hasHome: boolean; saveAsHome: boolean }): boolean {
  return !input.hasHome && input.saveAsHome
}

/** Venue fields for a new gig: the pin, or "no fixed place" said out loud (the server otherwise uses the home pin). */
export function venueCreateFields(venue: Place | null | undefined): { locationLat?: number; locationLng?: number; noVenue?: true } {
  if (venue === undefined) return {}
  return venue ? { locationLat: venue.lat, locationLng: venue.lng } : { noVenue: true }
}

/** The place a new gig starts with: the home pin, but only while the gig is in the poster's own barangay. */
export function defaultVenue<P extends Place>(homePin: P | null, ownKey: string, locationKey: string): P | undefined {
  return homePin && ownKey && ownKey === locationKey ? homePin : undefined
}

/** Keep the chosen barangay on an account that has none, when the place is (or becomes) home. */
export function savesBarangay(input: { hasBarangay: boolean; homePin: Place | null; pin: Place; saveAsHome: boolean }): boolean {
  if (input.hasBarangay) return false
  return input.homePin ? input.homePin.lat === input.pin.lat && input.homePin.lng === input.pin.lng : input.saveAsHome
}
