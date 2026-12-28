import assert from 'node:assert/strict'
import { test } from 'node:test'
import { serviceCovers } from '../src/lib/service-covers.ts'

const s = (name: string, image: string | null, isActive = true) => ({ name, image, rate: 100, isActive }) as never

test('services with a photo come first, in the order the gigster chose', () => {
  assert.deepEqual(serviceCovers([s('a', null), s('b', 'b.jpg'), s('c', 'c.jpg')]).map((c) => c.title), ['b', 'c', 'a'])
})

test('each picture knows its own service, so a tap opens the right one', () => {
  const covers = serviceCovers([{ ...(s('a', null) as object), id: 11 }, { ...(s('b', 'b.jpg') as object), id: 22 }] as never)
  assert.deepEqual(covers.map((c) => c.id), [22, 11])
})

test('services that are switched off are left out', () => {
  assert.deepEqual(serviceCovers([s('a', 'a.jpg', false), s('b', 'b.jpg')]).map((c) => c.title), ['b'])
})

test('no photo at all means no picture area', () => {
  assert.deepEqual(serviceCovers([s('a', null), s('b', '')]), [])
  assert.deepEqual(serviceCovers(undefined), [])
})
