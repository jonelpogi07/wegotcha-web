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

/** The key a landmark is remembered under: home, one spot (about 100 m), or no fixed place. */
export function placeKey(pin: Place | null | undefined, homePin: Place | null, becomesHome = false): string {
  if (!pin) return 'none'
  const home = homePin ? homePin.lat === pin.lat && homePin.lng === pin.lng : becomesHome
  return home ? 'home' : `${pin.lat.toFixed(3)},${pin.lng.toFixed(3)}`
}

/** Said after a device location that is too rough to trust (laptops can be off by kilometres). */
export function accuracyNote(metres: number | null | undefined): string | null {
  if (metres == null || metres <= 100) return null
  return t('Your location is only close by (about {0} away). Check the pin and move it if it is off.', metres >= 1000 ? `${(metres / 1000).toFixed(1)} km` : `${Math.round(metres)} m`)
}
