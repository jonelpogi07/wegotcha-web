import { t } from './t.ts'

/** Where this device is now, for a report that only counts at the place itself. */
export function whereAmI(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    const lost = () => reject(new Error(t('We could not find your location. Turn on location, then try again.')))
    if (!navigator.geolocation) return lost()
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }),
      (error) => error.code === error.PERMISSION_DENIED
        ? reject(new Error(t('Allow location for wegotcha first, so we can see that you are at the property.')))
        : lost(),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
    )
  })
}
