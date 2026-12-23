import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ageOn, idCheckError, type IdCheckFields } from '../src/lib/id-check.ts'

const TODAY = '2026-12-23'
const ok: IdCheckFields = { idType: 'PASSPORT', idNumber: 'P123-4567', birthDate: '1998-03-05', hasIdPhoto: true, hasSelfie: true, consent: true }

test('ageCountsOnlyFinishedYears', () => {
  assert.equal(ageOn('2008-12-23', TODAY), 18)
  assert.equal(ageOn('2008-12-24', TODAY), 17)
})

test('aCompleteFormCanBeSent', () => assert.equal(idCheckError(ok, TODAY), null))

test('eachMissingPartIsNamed', () => {
  assert.match(idCheckError({ ...ok, idType: '' }, TODAY)!, /ID type/)
  assert.match(idCheckError({ ...ok, idNumber: ' - 12' }, TODAY)!, /ID number/)
  assert.match(idCheckError({ ...ok, birthDate: '' }, TODAY)!, /birth date/)
  assert.match(idCheckError({ ...ok, birthDate: '2008-12-24' }, TODAY)!, /18 or older/)
  assert.match(idCheckError({ ...ok, hasIdPhoto: false }, TODAY)!, /photo of your ID/)
  assert.match(idCheckError({ ...ok, hasSelfie: false }, TODAY)!, /selfie/)
  assert.match(idCheckError({ ...ok, consent: false }, TODAY)!, /Agree/)
})
