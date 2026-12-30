import { test } from 'node:test'
import assert from 'node:assert/strict'
import { navigationUrls, riderNavigation } from '../src/lib/navigate-links.ts'

const store = { lat: 15.27, lng: 120.56 }
const client = { lat: 15.3, lng: 120.6 }

test('navigationUrls builds the Google Maps and Waze links', () => {
  assert.deepEqual(navigationUrls(client), {
    googleMaps: 'https://www.google.com/maps/dir/?api=1&destination=15.3,120.6',
    waze: 'https://waze.com/ul?ll=15.3,120.6&navigate=yes',
  })
})

test('before pickup Google goes via the store and Waze to the store', () => {
  const n = riderNavigation('READY_FOR_PICKUP', store, client)
  assert.equal(n.toClient, false)
  assert.equal(n.googleMaps, 'https://www.google.com/maps/dir/?api=1&destination=15.3,120.6&waypoints=15.27,120.56&travelmode=driving')
  assert.equal(n.waze, 'https://waze.com/ul?ll=15.27,120.56&navigate=yes')
})

test('after pickup both go straight to the client', () => {
  const n = riderNavigation('PICKED_UP', store, client)
  assert.equal(n.toClient, true)
  assert.equal(n.googleMaps, 'https://www.google.com/maps/dir/?api=1&destination=15.3,120.6&travelmode=driving')
  assert.equal(n.waze, 'https://waze.com/ul?ll=15.3,120.6&navigate=yes')
})

test('on the way back both go to the store', () => {
  const n = riderNavigation('PICKED_UP', store, client, true)
  assert.equal(n.toClient, false)
  assert.equal(n.googleMaps, 'https://www.google.com/maps/dir/?api=1&destination=15.27,120.56&travelmode=driving')
  assert.equal(n.waze, 'https://waze.com/ul?ll=15.27,120.56&navigate=yes')
})
