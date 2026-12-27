import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loadOwnCity } from '../src/lib/locations.ts'
import { cleanVoiceTranscript } from '../src/lib/voice-transcript.ts'

test('voice text restores place names of the own city only', async () => {
  await loadOwnCity('Bamban, Tarlac')
  assert.equal(cleanVoiceTranscript('clean my house in santo nino bamban tarlac'), 'Clean my house in Santo Niño Bamban Tarlac.')
  assert.equal(cleanVoiceTranscript('fix a pipe in anupol'), 'Fix a pipe in Anupul.')
  await loadOwnCity('Tagum City, Davao del Norte')
  assert.equal(cleanVoiceTranscript('groceries sa tagum'), 'Groceries sa Tagum.')
  assert.equal(cleanVoiceTranscript('fix a pipe in anupol bamban'), 'Fix a pipe in anupol bamban.')
})
