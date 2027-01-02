import { test } from 'node:test'
import assert from 'node:assert/strict'
import { canReportChat, chatReportReasons, photoFailure, photoState, reportSubject } from '../src/lib/chat-photo.ts'

const url = 'https://res.cloudinary.com/x/image/upload/v1/gig-marketplace/chat/a.jpg'
const photo = (data?: string) => photoState({ type: 'photo', data })

test('a message that is not a photo has no photo state, even with the body "Photo"', () => {
  assert.equal(photoState({ type: 'text', data: JSON.stringify({ url }) }), null)
  assert.equal(photoState({}), null)
})

test('a photo shows only a Cloudinary link; anything else reads as expired', () => {
  assert.deepEqual(photo(JSON.stringify({ url })), { url })
  for (const data of [undefined, '', 'nope', 'null', '{}', '{"expired":true}', '{"url":5}', '{"url":"http://res.cloudinary.com/a.jpg"}',
    '{"url":"https://res.cloudinary.com.evil.test/a.jpg"}', '{"url":"javascript:alert(1)"}']) {
    assert.equal(photo(data), 'expired', String(data))
  }
})

test('gig, stay and order chats can be reported; system threads, staff and yourself cannot', () => {
  const can = (threadId: number, more = {}) => canReportChat({ threadId, asStaff: false, otherId: 2, me: 1, ...more })
  for (const id of [7, -2_000_000_005, -3_000_000_005, -4_000_000_005, -5_000_000_005]) assert.equal(can(id), true, String(id))
  assert.equal(can(-7), false)
  assert.equal(can(7, { asStaff: true }), false)
  assert.equal(can(-3_000_000_005, { otherId: 1 }), false)
})

test('stay and order chats show "Scam" and still send the value the server knows', () => {
  const scam = (id: number) => chatReportReasons(id).find((r) => r.value === 'Scam / Fake gig')?.label
  assert.equal(scam(7), 'Scam / Fake gig')
  assert.equal(scam(-2_000_000_005), 'Scam')
  assert.equal(scam(-3_000_000_005), 'Scam')
})

test('409 closes the chat, 429 drops the photo, anything else can be retried', () => {
  assert.equal(photoFailure(409), 'closed')
  assert.equal(photoFailure(429), 'limit')
  for (const status of [0, 400, 403, 500, 503]) assert.equal(photoFailure(status), 'retry', String(status))
})

test('the admin sees which stay or order a report is about', () => {
  assert.equal(reportSubject({ targetKind: 'STAY_BOOKING', targetId: 12 }), 'Stay booking #12')
  assert.equal(reportSubject({ targetKind: 'MERCHANT_ORDER', targetId: 54 }), 'Order #54')
  assert.equal(reportSubject({ targetKind: 'GIG', targetId: 3 }), null)
  assert.equal(reportSubject({}), null)
})
