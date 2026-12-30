/** Free deep links: open the installed Google Maps / Waze app (or their website), no API key. */
export function navigationUrls(dest: { lat: number; lng: number }): { googleMaps: string; waze: string } {
  const ll = `${dest.lat},${dest.lng}`
  return {
    googleMaps: `https://www.google.com/maps/dir/?api=1&destination=${ll}`,
    waze: `https://waze.com/ul?ll=${ll}&navigate=yes`,
  }
}

/**
 * The rider's links for the current leg (same rule as the app). Before pickup, Google starts at the rider's
 * location and stops at the store on the way to the client; Waze takes one destination, so it goes to the store.
 */
export function riderNavigation(status: string, store: { lat: number; lng: number }, client: { lat: number; lng: number }, returning = false): { googleMaps: string; waze: string; toClient: boolean } {
  if (returning) {
    const back = navigationUrls(store)
    return { googleMaps: `${back.googleMaps}&travelmode=driving`, waze: back.waze, toClient: false }
  }
  const toClient = status === 'PICKED_UP'
  const google = navigationUrls(client).googleMaps
  return {
    googleMaps: toClient ? `${google}&travelmode=driving` : `${google}&waypoints=${store.lat},${store.lng}&travelmode=driving`,
    waze: navigationUrls(toClient ? client : store).waze,
    toClient,
  }
}
