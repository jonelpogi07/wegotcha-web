import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
// @ts-expect-error a plain JS file that Vercel runs
import { GET, previewHtml } from '../api/preview.js'

test('a shared store shows its own name, words and photo', () => {
  const html = previewHtml('merchants', '5', { name: 'Anupul Bakery', tagline: 'Fresh pandesal', barangay: 'Anupul', city: 'Bamban', bannerImage: 'https://res.cloudinary.com/x/image/upload/v1/a.png' })
  assert.match(html, /og:title" content="Anupul Bakery on wegotcha"/)
  assert.match(html, /og:description" content="Fresh pandesal · Anupul, Bamban"/)
  assert.match(html, /og:image" content="https:\/\/res\.cloudinary\.com\/x\/image\/upload\/c_fill,w_1200,h_630,q_auto,f_jpg\/v1\/a\.png"/)
  assert.match(html, /og:url" content="https:\/\/wegotcha\.vercel\.app\/merchants\/5"/)
})

test('a name cannot add code to the page, and no photo gives the icon', () => {
  const html = previewHtml('services', '5', { name: '"><script>alert(1)</script>', bio: "it's", thumbnailImage: 'https://evil.example/x.png' })
  assert.doesNotMatch(html, /<script>alert/)
  assert.match(html, /apple-touch-icon\.png/)
})

test('a shared gig shows its title, pay, barangay and first photo, and nothing private', () => {
  const gig = { status: 'OPEN', title: 'Linis ng bahay', amount: 500, compensationType: 'FIXED', barangay: 'Anupul', city: 'Bamban', landmark: 'green gate',
    description: 'call 09171234567', poster: { fullName: 'Ana Reyes' }, images: ['https://res.cloudinary.com/x/image/upload/v1/g.png'] }
  const html = previewHtml('jobs', '9', gig)
  assert.match(html, /og:title" content="Linis ng bahay · ₱500"/)
  assert.match(html, /og:description" content="Gig in Anupul, Bamban\. Open it on wegotcha to apply\."/)
  assert.match(html, /og:image" content="[^"]*c_fill,w_1200,h_630/)
  assert.match(html, /og:url" content="https:\/\/wegotcha\.vercel\.app\/jobs\/9"/)
  assert.doesNotMatch(html, /green gate|0917|Ana Reyes/)
  assert.match(previewHtml('jobs', '9', { ...gig, compensationType: 'HOURLY', amount: 1500 }), /₱1,500\/hour/)
  assert.match(previewHtml('jobs', '9', { ...gig, status: 'COMPLETED' }), /For everything you need, wegotcha!/)
})

test('links to a gig, store, service and stay all reach the card, an edit page does not', () => {
  const { rewrites } = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
  assert.equal(rewrites[0].source, '/:kind(merchants|services|properties|jobs|gigsters)/:id(\\d+)')
})

test('a shared gigster shows name, rating, services and town, never the barangay or their own words', () => {
  const gigster = { fullName: 'Ana Cruz', avatarUrl: null, bio: 'call 09171234567', barangay: 'Anupul', city: 'Bamban, Tarlac', ratingAverage: 4.86, ratingCount: 7,
    services: [{ name: 'Music remix', rate: 800, image: 'https://res.cloudinary.com/x/image/upload/v1/s.png' }, { name: 'Dance lessons', rate: 1500 }, { name: 'C', rate: 1 }, { name: 'D', rate: 1 }] }
  const html = previewHtml('gigsters', '7', gigster)
  assert.match(html, /og:title" content="Ana Cruz on wegotcha"/)
  assert.match(html, /og:description" content="★ 4\.9 \(7\) · Music remix, Dance lessons, C · Bamban, Tarlac"/)
  assert.match(html, /og:image" content="[^"]*\/v1\/s\.png"/)
  assert.match(html, /og:url" content="https:\/\/wegotcha\.vercel\.app\/gigsters\/7"/)
  assert.doesNotMatch(html, /Anupul|0917/)
  assert.match(previewHtml('gigsters', '7', { ...gigster, avatarUrl: 'https://res.cloudinary.com/x/image/upload/v1/me.png' }), /c_fill,g_auto,w_1200[^"]*\/me\.png/)
  assert.match(previewHtml('gigsters', '7', { ...gigster, ratingCount: 0, services: [] }), /og:description" content="Bamban, Tarlac"/)
  assert.match(previewHtml('gigsters', '7', null), /For everything you need, wegotcha!/)
})

test('a hidden or missing place gets the general card, and a bad link is refused', async () => {
  assert.match(previewHtml('merchants', '5', null), /For everything you need, wegotcha!/)
  assert.equal((await GET(new Request('https://x.test/api/preview?kind=users&id=1'))).status, 404)
  assert.equal((await GET(new Request('https://x.test/api/preview?kind=merchants&id=1/../2'))).status, 404)
})

test('only link readers are sent to the card, before the rule that serves the website', () => {
  const { rewrites } = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
  const reader = new RegExp(`^${rewrites[0].has[0].value}$`)
  assert.equal(rewrites[0].destination, '/api/preview?kind=:kind&id=:id')
  for (const agent of ['facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', 'WhatsApp/2.23', 'TelegramBot (like TwitterBot)', 'Viber']) assert.match(agent, reader)
  assert.doesNotMatch('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480]', reader)
})

test('a person whose in-app browser looks like a link reader is moved to the real page, once', async () => {
  assert.match(previewHtml('merchants', '7', null), /<script>location\.replace\("\/merchants\/7\?open=1"\)<\/script>/)
  const { readFileSync } = await import('node:fs')
  const rule = JSON.parse(readFileSync('vercel.json', 'utf8')).rewrites.find((r: { destination: string }) => r.destination.startsWith('/api/preview'))
  assert.deepEqual(rule.missing, [{ type: 'query', key: 'open' }])
})
