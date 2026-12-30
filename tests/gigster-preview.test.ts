import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { gigsterPreview, listedAsGigster } from '../src/lib/gigster-preview.ts'

const read = (path: string) => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const service = (id: number, isActive: boolean, skill: string | null) => ({ id, gigsterId: 7, name: `S${id}`, skill, description: null, image: null, photos: [], rate: 500, estimatedDuration: null, isActive, sortOrder: id })
const user = {
  id: 7, fullName: 'Ana Cruz', avatarUrl: 'a.jpg', bio: 'Hi', barangay: 'Anupul', city: 'Bamban', ratingAverage: 4.5, ratingCount: 2, completedGigs: 3,
  phoneVerified: true, idVerified: true, skills: ['EVENTS'], availableDays: ['Mon'], rateType: 'HOURLY', isNegotiable: true,
  email: 'ana@example.com', phone: '09170000000', gcashNumber: '09170000000', homeLat: 15.1, homeLng: 120.5,
}

test('my card holds what clients see: active services and their skills only', () => {
  const card = gigsterPreview(user as never, [service(1, true, 'CLEANING'), service(2, false, 'EVENTS'), service(3, true, 'CLEANING')] as never)
  assert.deepEqual(card.services.map((s) => s.id), [1, 3])
  assert.deepEqual(card.skills, ['CLEANING'])
  assert.deepEqual([card.fullName, card.avatarUrl, card.ratingCount, card.completedGigs, card.rateType, card.isNegotiable], ['Ana Cruz', 'a.jpg', 2, 3, 'HOURLY', true])
})

test('my card never carries private details', () => {
  const card = gigsterPreview(user as never, [])
  for (const key of ['email', 'phone', 'gcashNumber', 'homeLat', 'homeLng']) assert.ok(!(key in card), key)
})

test('a new account still gets a card', () => {
  const card = gigsterPreview({ ...user, completedGigs: undefined, availableDays: undefined, rateType: undefined, isNegotiable: undefined } as never, [])
  assert.deepEqual([card.completedGigs, card.availableDays, card.rateType, card.isNegotiable], [0, [], null, false])
})

test('store and service owners are not in the Gigsters list', () => {
  assert.equal(listedAsGigster({ merchant: null, provider: null }), true)
  assert.equal(listedAsGigster({ merchant: { id: 1 }, provider: null }), false)
  assert.equal(listedAsGigster({ merchant: null, provider: { id: 1 } }), false)
})

test('the photo circle opens my card, and the preview cannot book, invite or block', () => {
  assert.match(read('src/pages/explore-page.tsx'), /'ADMIN' \? '\/profile' : '\/profile\/preview'/)
  assert.match(read('src/pages/profile-section-page.tsx'), /to="\/profile\/preview"/)
  assert.equal(read('src/components/gigster/gigster-card.tsx').match(/disabled=\{preview\}/g)?.length, 2)
  const sheet = read('src/components/gigster/gigster-detail-sheet.tsx')
  assert.equal(sheet.match(/disabled=\{preview\}/g)?.length, 2)
  assert.match(sheet, /onInvite && !preview \?/)
})

test('while a business check is loading or failed, the page makes no claim about the list', () => {
  assert.equal(listedAsGigster({ merchant: undefined, provider: null }), undefined)
  assert.equal(listedAsGigster({ merchant: null, provider: undefined }), undefined)
  assert.equal(listedAsGigster({ merchant: { id: 1 }, provider: undefined }), false)
  assert.match(read('src/components/gigster/gigster-preview.tsx'), /Could not load this page/)
})

test('a gigster has a page with a link, and people can share it', () => {
  assert.match(read('src/App.tsx'), /path: '\/gigsters\/:id'/)
  const sheet = read('src/components/gigster/gigster-detail-sheet.tsx')
  assert.match(sheet, /<ShareButton path=\{`\/gigsters\/\$\{gigster\.id\}`\}/)
  assert.match(sheet, /loginHref\(`\/gigsters\/\$\{gigster\.id\}`\)/)
  assert.match(read('src/pages/gigster-page.tsx'), /<GigsterDetailSheet page[\s\S]*<InviteGigsterModal/)
  assert.match(read('src/pages/explore-page.tsx'), /<InviteGigsterModal/)
  assert.match(read('src/pages/profile-section-page.tsx'), /<ShareMyCard/)
  // Never "no open gigs" while they are still loading.
  assert.match(read('src/components/gigster/invite-gigster-modal.tsx'), /isLoading \? <BrandLoader/)
})

test('a visitor who is not logged in can read the reviews', () => {
  assert.match(read('src/components/gigster/gigster-detail-sheet.tsx'), /\{gigster\.ratingCount > 0 \? <ListingReviews kind="gigsters"/)
  assert.match(read('src/services/api.ts'), /\/jobs\/gigsters\/\$\{id\}\/reviews/)
})

test('Share sits at the top beside the X, like on store pages', () => {
  // Not on my own preview: the page behind it has Share, and only when my link opens.
  assert.match(read('src/components/gigster/gigster-detail-sheet.tsx'), /action=\{preview \? null : <><SaveButton kind="GIGSTER".*<ShareButton path=/)
  assert.match(read('src/pages/gigster-page.tsx'), /action=\{(gigster \? )?<><SaveButton kind="GIGSTER".*<ShareButton path=/)
})
