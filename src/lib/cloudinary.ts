const TRANSFORM_TOKEN = /^[a-z]{1,2}_[^,]+$/i

/**
 * Adds `f_auto,q_auto,w_{width}` to a Cloudinary upload URL.
 * Other hosts and URLs that already carry a transform are returned unchanged.
 */
export function cloudinaryUrl(url: string, width: number): string {
  if (!url) return url
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return url
  }
  if (parsed.hostname !== 'res.cloudinary.com') return url
  const marker = '/upload/'
  const idx = url.indexOf(marker)
  if (idx === -1) return url
  const prefix = url.slice(0, idx + marker.length)
  const rest = url.slice(idx + marker.length)
  const slash = rest.indexOf('/')
  const first = slash === -1 ? rest : rest.slice(0, slash)
  if (first.split(',').some((token) => TRANSFORM_TOKEN.test(token))) return url
  return `${prefix}f_auto,q_auto,w_${width}/${rest}`
}
