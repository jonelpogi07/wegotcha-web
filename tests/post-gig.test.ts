import assert from 'node:assert/strict'
import { aboutKm, dropoffText, gigPlace, homeOf, pinKm, withinKm } from '../src/lib/geo.ts'
import { test } from 'node:test'
import { guessCategory } from '../src/lib/gig-guess.ts'
import { canPostAgain, gigDescription, postAgainFields } from '../src/lib/post-again.ts'
import { landmarkFor, withLandmark } from '../src/lib/landmark-memory.ts'
import { accuracyNote, placeKey, venueCreateFields } from '../src/lib/venue.ts'

const guesses: [string, string | undefined][] = [
  ['Maglinis ng bahay', 'CLEANING'],
  ['Palinis po ng dalawang kwarto', 'CLEANING'],
  ['Linisin ang garahe', 'CLEANING'],
  ['House cleaning on Saturday', 'CLEANING'],
  ['Labandera, dalawang sako', 'CLEANING'],
  ['Maglaba ng damit', 'CLEANING'],
  ['Linis ng aircon', 'APPLIANCE_AIRCON'],
  ['Sira ang ref namin', 'APPLIANCE_AIRCON'],
  ['Tubero para sa tumutulong gripo', 'HOME_REPAIR'],
  ['Ayusin ang bubong', 'HOME_REPAIR'],
  ['Magpintura ng gate', 'HOME_REPAIR'],
  ['Need a plumber', 'HOME_REPAIR'],
  ['Gupit ng buhok', 'BEAUTY_GROOMING'],
  ['Make-up for a wedding', 'BEAUTY_GROOMING'],
  ['Maghakot ng gamit', 'MOVING_HAULING'],
  ['Lipat bahay', 'MOVING_HAULING'],
  ['Yaya para sa baby', 'CAREGIVING_PET'],
  ['Magbantay ng aso', 'CAREGIVING_PET'],
  ['Tutor sa Math', 'TUTORING_LESSONS'],
  ['Photographer sa binyag', 'PHOTOGRAPHY_MEDIA'],
  ['Waiter para sa kasal', 'EVENTS'],
  ['Mag-encode ng forms', 'DIGITAL_ADMIN'],
  // Words that only look like a match.
  ['Magtanim sa labas ng bahay', undefined],
  ['Kailangan ng kasama sa pila', undefined],
  ['Refund assistance', undefined],
  ['Party of two', 'EVENTS'],
  ['Padala ng pagkain', undefined],
  ['', undefined],
]
for (const [text, want] of guesses) test(`guess: "${text}"`, () => assert.equal(guessCategory(text), want))

const gig = {
  id: 7, title: 'Linis', description: 'Dalawang kwarto', category: 'CLEANING', compensationType: 'HOURLY', amount: 150,
  paymentMethods: ['GCASH'], barangay: 'Banaba', city: 'Bamban', landmark: 'Green gate', timing: 'SCHEDULED',
  scheduledAt: '2026-01-02T08:00', estimatedDuration: '2 hours', images: ['a', 'b'], isNegotiable: true, status: 'COMPLETED',
  sourceType: 'STANDARD', visibility: 'PUBLIC', location: { lat: 1, lng: 2, label: null },
} as never as Parameters<typeof postAgainFields>[0]

test('post again keeps everything except the old date', () => {
  const f = postAgainFields(gig)
  assert.deepEqual(f, {
    title: 'Linis', description: 'Dalawang kwarto', category: 'CLEANING', compensationType: 'HOURLY', amount: '150',
    paymentMethods: ['GCASH'], landmark: 'Green gate', timing: 'SCHEDULED', duration: '2 hours',
    images: ['a', 'b'], cardColor: null, cardDesign: null, isNegotiable: true, venue: { lat: 1, lng: 2, label: null },
  })
})
test('post again: blank details stay blank, errands get a new guess, no place stays no place', () => {
  const f = postAgainFields({ ...gig, description: 'Linis', category: 'ERRANDS_DELIVERY', location: null })
  assert.equal(f.description, '')
  assert.equal(f.category, null)
  assert.equal(f.venue, null)
})
test('post again is for closed regular gigs only', () => {
  assert.equal(canPostAgain(gig), true)
  assert.equal(canPostAgain({ ...gig, status: 'CANCELLED' }), true)
  assert.equal(canPostAgain({ ...gig, status: 'OPEN' }), false)
  assert.equal(canPostAgain({ ...gig, status: 'IN_PROGRESS' }), false)
  assert.equal(canPostAgain({ ...gig, visibility: 'DIRECT' }), false)
  assert.equal(canPostAgain({ ...gig, sourceType: 'SERVICE' }), false)
  assert.equal(canPostAgain({ ...gig, targetGigsterId: 3 }), false)
})
test('blank details send the title', () => {
  assert.equal(gigDescription('  Linis ', '  '), 'Linis')
  assert.equal(gigDescription('Linis', ' Two rooms '), 'Two rooms')
})

test('landmark is kept per user and place', () => {
  let saved = withLandmark(null, 5, 'A|X', ' Green gate ')
  saved = withLandmark(saved, 5, 'B|X', 'Tindahan')
  assert.equal(landmarkFor(saved, 5, 'A|X'), 'Green gate')
  assert.equal(landmarkFor(saved, 5, 'B|X'), 'Tindahan')
  assert.equal(landmarkFor(saved, 6, 'A|X'), '')
  assert.equal(landmarkFor(saved, undefined, 'A|X'), '')
  assert.equal(landmarkFor(withLandmark(saved, 5, 'A|X', ''), 5, 'A|X'), '')
  assert.equal(landmarkFor(withLandmark(saved, 6, 'C|X', 'z'), 5, 'A|X'), '', 'another account replaces it')
  assert.equal(landmarkFor('not json', 5, 'A|X'), '')
})

const home = { lat: 1, lng: 2 }
test('a landmark belongs to home, to a spot, or to no place', () => {
  assert.equal(placeKey(home, home), 'home')
  assert.equal(placeKey(home, null, true), 'home', 'about to become the home pin')
  assert.equal(placeKey(home, null, false), '1.000,2.000')
  assert.equal(placeKey({ lat: 1.5, lng: 2 }, home, true), '1.500,2.000')
  assert.equal(placeKey(null, home), 'none')
  assert.equal(placeKey(undefined, home), 'none')
})
test('a rough device location is said, a good one is not', () => {
  assert.equal(accuracyNote(20), null)
  assert.equal(accuracyNote(null), null)
  assert.match(accuracyNote(250) ?? '', /250 m/)
  assert.match(accuracyNote(5400) ?? '', /5\.4 km/)
})
test('no fixed place is said out loud', () => {
  assert.deepEqual(venueCreateFields(null), { noVenue: true })
  assert.deepEqual(venueCreateFields(home), { locationLat: 1, locationLng: 2 })
  assert.deepEqual(venueCreateFields(undefined), {})
})
test('rough distances and places read plainly', () => {
  assert.equal(aboutKm(0), 'Less than 1 km away')
  assert.equal(aboutKm(3), 'About 3 km away')
  assert.equal(gigPlace({ hasPlace: false, distanceKm: null }), 'No fixed place')
  assert.equal(gigPlace({ hasPlace: true, distanceKm: 3 }), 'About 3 km away')
  assert.equal(gigPlace({ hasPlace: true, distanceKm: null }), 'Pinned on the map')
  assert.equal(dropoffText({ landmark: 'Green gate', barangay: '', city: '' }), 'Green gate')
  assert.equal(dropoffText({ barangay: 'Anupul', city: 'Bamban' }), 'Anupul, Bamban')
  assert.equal(dropoffText({ barangay: '', city: '' }), 'Pinned on the map')
})
test('the distance filter hides unknown distances only while it is on', () => {
  assert.equal(withinKm(null, null), true)
  assert.equal(withinKm(null, 5), false)
  assert.equal(withinKm(5, 5), true)
  assert.equal(withinKm(5.1, 5), false)
  assert.equal(pinKm(homeOf({ homeLat: 1, homeLng: 2 }), { lat: null, lng: 2 }), null)
  assert.equal(pinKm(homeOf({ homeLat: 1, homeLng: 2 }), { lat: 1, lng: 2 }), 0)
  assert.equal(homeOf(null), null)
})
