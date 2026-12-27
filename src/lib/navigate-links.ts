/** Free deep links: open the installed Google Maps / Waze app (or their website), no API key. */
export function navigationUrls(dest: { lat: number; lng: number }): { googleMaps: string; waze: string } {
  const ll = `${dest.lat},${dest.lng}`
  return {
    googleMaps: `https://www.google.com/maps/dir/?api=1&destination=${ll}`,
    waze: `https://waze.com/ul?ll=${ll}&navigate=yes`,
  }
}
