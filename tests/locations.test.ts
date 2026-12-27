import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaultLocationKey, findBarangays, findCities, loadOwnCity, loadPlaces, spokenPlace } from '../src/lib/locations.ts'

const places = await loadPlaces()

test('the list covers the whole country and keeps saved Bamban addresses', () => {
  assert.equal(places.size, 1642)
  assert.equal([...places.values()].reduce((n, b) => n + b.length, 0), 42010)
  assert.equal(places.get('Bamban, Tarlac')?.length, 15)
  assert.ok(places.get('Bamban, Tarlac')?.includes('Santo Niño'))
  assert.equal(places.get('Manila, Metro Manila')?.length, 897)
})

test('typing a city suggests it, best match first', () => {
  assert.equal(findCities(places, 'bamb')[0], 'Bamban, Tarlac')
  assert.equal(findCities(places, 'tagum')[0], 'Tagum City, Davao del Norte')
  assert.equal(findCities(places, 'City of Tagum')[0], 'Tagum City, Davao del Norte')
  assert.equal(findCities(places, 'quezon city')[0], 'Quezon City, Metro Manila')
  assert.equal(findCities(places, 'manila city')[0], 'Manila, Metro Manila')
  assert.equal(findCities(places, 'las pinas')[0], 'Las Piñas City, Metro Manila')
  assert.equal(findCities(places, 'san jose batangas')[0], 'San Jose, Batangas')
  assert.deepEqual(findCities(places, '  '), [])
  assert.deepEqual(findCities(places, 'zzzz'), [])
})

test('barangays list whole, then narrow while typing', () => {
  assert.equal(findBarangays(places, 'Bamban, Tarlac', '').length, 15)
  assert.deepEqual(findBarangays(places, 'Bamban, Tarlac', 'sto nino'), ['Santo Niño'])
  assert.deepEqual(findBarangays(places, 'Bamban, Tarlac', 'san r'), ['San Rafael', 'San Roque'])
  assert.deepEqual(findBarangays(places, 'Nowhere', ''), [])
})

test('a saved address is kept as it is, an incomplete one starts empty', () => {
  assert.equal(defaultLocationKey({ barangay: 'San Roque', city: 'Marikina City, Metro Manila' }), 'San Roque|Marikina City, Metro Manila')
  assert.equal(defaultLocationKey({ barangay: 'San Roque', city: '' }), '')
})

test('voice hears places of the own city only, as whole words', async () => {
  await loadOwnCity('Bamban, Tarlac')
  assert.equal(spokenPlace('clean my house in san roque')?.area, 'San Roque, Bamban')
  assert.equal(spokenPlace('groceries in Bamban')?.area, 'Bamban, Tarlac')
  assert.equal(spokenPlace('someone from Lourdeson'), undefined)
  // The voice sheet writes "Location: ..." and reads it back.
  assert.equal(spokenPlace('Location: Anupul, Bamban.')?.barangay, 'Anupul')
  assert.equal(spokenPlace('Location: Bamban, Tarlac.')?.area, 'Bamban, Tarlac')
  await loadOwnCity('Manila, Metro Manila')
  assert.equal(spokenPlace('pick up at Barangay 12 today')?.barangay, 'Barangay 12')
  await loadOwnCity('Abuyog, Leyte')
  assert.equal(spokenPlace('linis sa bahay ko'), undefined)
  await loadOwnCity(null)
  assert.equal(spokenPlace('clean my house in san roque'), undefined)
})
