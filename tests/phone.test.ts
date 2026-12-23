import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cleanPhone, phoneError } from '../src/lib/phone.ts'
import { defaultLocationKey } from '../src/lib/locations.ts'

test('a mobile number is accepted however it is typed', () => {
  for (const ok of ['09171234567', '+639171234567', '0917 123 4567', '0917-123-4567']) assert.equal(phoneError(ok), null, ok)
  for (const bad of ['', '12345', '0917123456', '091712345678', '+6391712345678']) assert.ok(phoneError(bad), bad)
  assert.equal(cleanPhone('+63 917 123 4567'), '+639171234567')
})

test('no saved barangay means no place is chosen, never the first one', () => {
  assert.equal(defaultLocationKey(null), '')
  assert.equal(defaultLocationKey({ barangay: null, city: null }), '')
  assert.equal(defaultLocationKey({ barangay: 'Culubasa', city: 'Bamban, Tarlac' }), 'Culubasa|Bamban, Tarlac')
})
