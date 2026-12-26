import { test } from 'node:test'
import assert from 'node:assert/strict'
import { needsGigsterSetup, setupServices, SETUP_SKILLS } from '../src/lib/gigster-setup.ts'

test('the setup card shows only for a person with no services, store or service profile', () => {
  const none = { services: [], merchant: null, provider: null }
  assert.equal(needsGigsterSetup(none), true)
  assert.equal(needsGigsterSetup({ ...none, merchant: '' }), true) // an empty server answer reads as ''
  assert.equal(needsGigsterSetup({ ...none, services: [{}] }), false)
  assert.equal(needsGigsterSetup({ ...none, merchant: { id: 1 } }), false)
  assert.equal(needsGigsterSetup({ ...none, provider: { id: 1 } }), false)
  assert.equal(needsGigsterSetup({ ...none, services: undefined }), false)
  assert.equal(needsGigsterSetup({ ...none, merchant: undefined }), false)
})

test('one service per skill, named in English, and a price for each', () => {
  assert.equal(setupServices({}), null)
  assert.equal(setupServices({ CLEANING: '500', EVENTS: '' }), null)
  assert.equal(setupServices({ CLEANING: '0' }), null)
  const made = setupServices({ CLEANING: '500', TUTORING_LESSONS: '250' })
  assert.deepEqual(made?.map((s) => [s.name, s.skill, s.rate, s.isActive]), [['Cleaning', 'CLEANING', 500, true], ['Tutoring & Lessons', 'TUTORING_LESSONS', 250, true]])
})
