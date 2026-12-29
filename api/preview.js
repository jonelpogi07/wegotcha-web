// The card Messenger, Viber and others show for a shared store, service, stay, gig or gigster. People get the normal website;
// only link readers are sent here (vercel.json). A person inside Viber or Pinterest can look like a link reader,
// so the script, which link readers do not run, moves them to the real page.
const SITE = 'https://wegotcha.vercel.app'
const API = 'https://wegotcha-backend.onrender.com/api/v1'
const KINDS = { merchants: 'merchants', services: 'service-providers', properties: 'properties', jobs: 'jobs', gigsters: 'jobs/gigsters' }

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** Only what a stranger may see: never the poster, landmark or their own words. */
function gigCard(job) {
  const pay = `₱${Number(job.amount).toLocaleString('en-US')}${job.compensationType === 'HOURLY' ? '/hour' : ''}`
  return {
    heading: `${job.title} · ${pay}`,
    description: `Gig in ${[job.barangay, job.city].filter(Boolean).join(', ')}. Open it on wegotcha to apply.`,
    bannerImage: job.images?.[0],
  }
}

/** Town only, and no bio: this card is seen by people who never opened wegotcha. */
function gigsterCard(g) {
  const services = g.services ?? []
  return {
    name: g.fullName,
    description: [g.ratingCount > 0 ? `★ ${Number(g.ratingAverage).toFixed(1)} (${g.ratingCount})` : '', services.slice(0, 3).map((s) => s.name).join(', ')].filter(Boolean).join(' · '),
    city: g.city,
    bannerImage: g.avatarUrl || services.find((s) => s.image)?.image,
  }
}

/** `item` null (hidden, gone, or the server is asleep) gives the general wegotcha card. */
export function previewHtml(kind, id, item) {
  if (kind === 'jobs') item = item?.status === 'OPEN' ? gigCard(item) : null
  if (kind === 'gigsters' && item) item = gigsterCard(item)
  const title = item?.heading ?? (item?.name ? `${item.name} on wegotcha` : 'For everything you need, wegotcha!')
  const about = item?.tagline || item?.bio || item?.description
  const area = item ? [item.barangay, item.city].filter(Boolean).join(', ') : ''
  const text = item ? [about, area].filter(Boolean).join(' · ').slice(0, 200) : 'Find gigs, gigsters, stores, services and places to stay near you.'
  const photo = item?.bannerImage || item?.thumbnailImage
  const own = typeof photo === 'string' && photo.startsWith('https://res.cloudinary.com/')
  const image = own ? photo.replace('/upload/', `/upload/c_fill,${kind === 'gigsters' ? 'g_auto,' : ''}w_1200,h_630,q_auto,f_jpg/`) : `${SITE}/icons/apple-touch-icon.png`
  const url = `${SITE}/${kind}/${id}`
  const og = { type: 'website', site_name: 'wegotcha', title, description: text, image, url }
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escape(title)}</title>
<meta name="description" content="${escape(text)}">
${Object.entries(og).map(([k, v]) => `<meta property="og:${k}" content="${escape(v)}">`).join('\n')}
<meta name="twitter:card" content="${own ? 'summary_large_image' : 'summary'}">
<script>location.replace(${JSON.stringify(`/${kind}/${id}?open=1`)})</script>
</head><body><a href="${escape(url)}">${escape(title)}</a></body></html>`
}

export async function GET(request) {
  const params = new URL(request.url).searchParams
  const kind = params.get('kind') ?? ''
  const id = params.get('id') ?? ''
  if (!Object.hasOwn(KINDS, kind) || !/^\d{1,12}$/.test(id)) return new Response('Not found', { status: 404 })
  let item = null
  try {
    const res = await fetch(`${API}/${KINDS[kind]}/${id}`, { signal: AbortSignal.timeout(7000) })
    if (res.ok) item = await res.json()
  } catch {
    // Asleep or offline: the general card is better than no card.
  }
  return new Response(previewHtml(kind, id, item), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}
