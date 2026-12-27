// No `@/` imports at runtime: node --test cannot resolve the alias. The website and the app keep the same copy.
import { t } from './t.ts'

/** What "near you" means in the lists. The server sorts with the same number (NearSort.LOCAL_KM). */
export const LOCAL_KM = 15

export type AreaKind = 'gigs' | 'gigsters' | 'services' | 'merchant' | 'properties'

export function isNear(km: number | null | undefined): boolean {
  return km != null && km <= LOCAL_KM
}

/** "12 stores · 3 near you". Without a home pin, or with nothing near, only the total. */
export function countLabel(total: string, kms: (number | null | undefined)[]): string {
  const near = kms.filter(isNear).length
  return near ? `${total} · ${t('{0} near you', near)}` : total
}

/** True when no search, category or filter is on: only then does an empty list say something about the area. */
export function nothingChosen(values: unknown[]): boolean {
  return values.every((v) => v == null || v === '' || (Array.isArray(v) && v.length === 0))
}

/** Which card goes on top of a list: ask for the home pin, say nothing is near yet, or none. Guests have no pin to ask for. */
export function areaCard({ user, hasHome, plain, kms }: { user: unknown; hasHome: boolean; plain: boolean; kms: (number | null | undefined)[] }): 'home' | 'empty' | null {
  if (!user) return null
  if (!hasHome) return 'home'
  return plain && !kms.some(isNear) ? 'empty' : null
}

/** What to say and offer when nothing is near. `to` is null for posting a gig, which each client opens its own way. */
export function emptyArea(kind: AreaKind): { title: string; body: string; action: string; to: string | null } {
  switch (kind) {
    case 'gigs':
      return { title: t('No gigs near you yet'), body: t('Be the first in your area. Post what you need and people nearby will see it.'), action: t('Post a gig'), to: null }
    case 'gigsters':
      return { title: t('No gigsters near you yet'), body: t('Be the first in your area. List what you can do so clients can book you.'), action: t('Add what you can do'), to: '/profile/work' }
    case 'services':
      return { title: t('No service providers near you yet'), body: t('Be the first in your area. Add your service so clients can book you.'), action: t('Offer a service'), to: '/service-dashboard' }
    case 'merchant':
      return { title: t('Stores near you are coming soon'), body: t('Deliveries start in Bamban, Tarlac and nearby towns. Have a store? You can set it up now.'), action: t('Open a store'), to: '/merchant-dashboard' }
    case 'properties':
      return { title: t('No places to stay near you yet'), body: t('Be the first in your area. List your rooms so guests can book them.'), action: t('List my place'), to: '/property-dashboard' }
  }
}

/** Why a store cannot deliver, or a warning that it is too far; null when all is well. An older server sends no ridersNearby. */
export function deliveryNote(store: { ridersNearby?: boolean | null }, km: number | null, maxKm: number | undefined): { blocks: boolean; text: string } | null {
  if (store.ridersNearby === false) return { blocks: true, text: t('No riders near this store yet, so it cannot deliver for now.') }
  // Roads are never shorter than the straight line, so this far is surely too far.
  if (km != null && maxKm != null && km > maxKm) return { blocks: false, text: t('This store is about {0} km from your home. Riders deliver up to {1} km.', Math.round(km), maxKm) }
  return null
}
