import { t } from './t.ts'
interface Point {
  lat: number
  lng: number
}

/** Great-circle distance in metres (haversine, Earth radius 6371000 m). */
export function distanceMeters(a: Point, b: Point): number {
  const rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad
  const dLng = (b.lng - a.lng) * rad
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2
  return 2 * 6371000 * Math.asin(Math.sqrt(h))
}

/** Straight-line km between two pins, rounded to 0.1; null when either pin is missing. */
export function kmBetween(a: Point | null, b: Point | null): number | null {
  if (!a || !b) return null
  return Math.round(distanceMeters(a, b) / 100) / 10
}

/** "1.1 km away"; "Under 0.1 km away" when the rounded distance is zero. */
export function distanceLabel(km: number): string {
  return km < 0.1 ? t('Under 0.1 km away') : t('{0} km away', km.toFixed(1))
}

/** The home pin of the person looking, or null (guest, or not set yet). */
export function homeOf(user: { homeLat?: number | null; homeLng?: number | null } | null | undefined): Point | null {
  return user?.homeLat != null && user.homeLng != null ? { lat: user.homeLat, lng: user.homeLng } : null
}

/** "About 3 km away", for places we only tell roughly (the server sends whole kilometres). */
export function aboutKm(km: number): string {
  return km < 1 ? t('Less than 1 km away') : t('About {0} km away', Math.round(km))
}

/** Where a gig is, for people who may not see the exact place yet. */
export function gigPlace(job: { hasPlace?: boolean | null; distanceKm?: number | null }): string {
  if (job.hasPlace === false) return t('No fixed place')
  return job.distanceKm != null ? aboutKm(job.distanceKm) : t('Pinned on the map')
}

/** Where an order goes. Old orders have a barangay instead of a landmark. */
export function dropoffText(o: { dropoffLabel?: string | null; landmark?: string | null; barangay?: string | null; city?: string | null }): string {
  return o.dropoffLabel || o.landmark || [o.barangay, o.city].filter(Boolean).join(', ') || t('Pinned on the map')
}

/** The distance filter choices, in km. */
export const KM_CHOICES = [3, 5, 10]

/** A place with an unknown distance is left out only while a distance is chosen. */
export function withinKm(km: number | null | undefined, maxKm: number | null): boolean {
  return maxKm == null || (km != null && km <= maxKm)
}

export function pinKm(home: Point | null, o: { lat?: number | null; lng?: number | null }): number | null {
  return kmBetween(home, o.lat != null && o.lng != null ? { lat: o.lat, lng: o.lng } : null)
}

/** Nearest first; places with an unknown distance go last, equal distances keep their order. */
export function nearestFirst<T>(list: readonly T[], kmOf: (item: T) => number | null | undefined): T[] {
  return [...list].sort((a, b) => {
    const x = kmOf(a) ?? Infinity
    const y = kmOf(b) ?? Infinity
    return x === y ? 0 : x - y
  })
}
