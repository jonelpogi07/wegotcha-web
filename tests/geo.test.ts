import { test } from 'node:test'
import assert from 'node:assert/strict'
import { kmBetween, distanceLabel, nearestFirst } from '../src/lib/geo.ts'

test('kmBetween rounds a straight-line distance to 0.1 km', () => {
  assert.equal(kmBetween({ lat: 15.49, lng: 120.59 }, { lat: 15.5, lng: 120.59 }), 1.1)
})

test('kmBetween is null when either pin is missing', () => {
  assert.equal(kmBetween(null, { lat: 15.5, lng: 120.59 }), null)
  assert.equal(kmBetween({ lat: 15.49, lng: 120.59 }, null), null)
})

test('distanceLabel reads like "1.1 km away", and "Under 0.1 km away" for next door', () => {
  assert.equal(distanceLabel(1.1), '1.1 km away')
  assert.equal(distanceLabel(12), '12.0 km away')
  assert.equal(distanceLabel(0), 'Under 0.1 km away')
})

test('nearestFirst puts unknown distances last and keeps ties in order', () => {
  const list = [{ id: 1, km: null }, { id: 2, km: 5 }, { id: 3, km: 0 }, { id: 4 }, { id: 5, km: 5 }] as { id: number; km?: number | null }[]
  assert.deepEqual(nearestFirst(list, (x) => x.km).map((x) => x.id), [3, 2, 5, 1, 4])
  assert.equal(list[0].id, 1)
})
