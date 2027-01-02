import assert from 'node:assert/strict'
import { test } from 'node:test'
import { limitValue, settingsForm } from '../src/lib/admin-settings.ts'
import { photoUrls } from '../src/lib/photo-limits.ts'
import type { SystemSettingsDTO } from '../src/types/index.ts'

test('a limit box: empty and 0 mean no limit, junk is dropped, and 1000 is the most', () => {
  assert.equal(limitValue(''), 0)
  assert.equal(limitValue('0'), 0)
  assert.equal(limitValue('abc'), 0)
  assert.equal(limitValue('05'), 5)
  assert.equal(limitValue('5000'), 1000)
})

test('an older server answer without the limits reads as no limit', () => {
  const form = settingsForm({} as SystemSettingsDTO)
  assert.deepEqual([form.maxActiveGigs, form.gigPhotosPerDay, form.profilePhotosPerDay, form.reviewPhotosPerDay], [0, 0, 0, 0])
})

test('a retry uploads only the photos that did not get through, and keeps their order', async () => {
  const photo = (id: string) => ({ id, url: `blob:${id}`, file: { name: id } as File })
  const images = [photo('a'), { id: 'old', url: 'https://cdn/old' }, photo('b'), photo('c')]
  const sent = new Map<string, string>()
  const calls: string[] = []
  let full = true
  const upload = async (file: File) => {
    calls.push(file.name)
    if (full && file.name === 'b') throw new Error('limit')
    return `https://cdn/${file.name}`
  }
  await assert.rejects(photoUrls(images, sent, upload), /limit/)
  assert.deepEqual([...sent.keys()].sort(), ['a', 'c'])
  full = false
  calls.length = 0
  assert.deepEqual(await photoUrls(images, sent, upload), ['https://cdn/a', 'https://cdn/old', 'https://cdn/b', 'https://cdn/c'])
  assert.deepEqual(calls, ['b'])
})
