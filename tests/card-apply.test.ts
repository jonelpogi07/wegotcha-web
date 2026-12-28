import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cardApply } from '../src/lib/card-apply.ts'

const job = (over: object = {}) => ({ id: 7, status: 'OPEN', poster: { id: 1 }, ...over }) as never
const me = { id: 2, role: 'USER' } as never
const app = (status: string, jobId = 7) => ({ jobId, status }) as never

test('a person who can earn may apply', () => {
  assert.equal(cardApply(job(), me, [], 'APPROVED'), 'apply')
  assert.equal(cardApply(job(), me, [app('PENDING', 8)], 'APPROVED'), 'apply')
})

test('a visitor logs in first, and an unapproved ID is checked first', () => {
  assert.equal(cardApply(job(), null, undefined, undefined), 'login')
  for (const status of ['NONE', 'PENDING', 'REJECTED'] as const) assert.equal(cardApply(job(), me, [], status), 'verify', status)
})

test('no button on my own gig, for an admin, or on a closed gig', () => {
  assert.equal(cardApply(job(), { id: 1, role: 'USER' } as never, [], 'APPROVED'), null)
  assert.equal(cardApply(job(), { id: 9, role: 'ADMIN' } as never, undefined, undefined), null)
  assert.equal(cardApply(job({ status: 'IN_PROGRESS' }), me, [], 'APPROVED'), null)
})

test('an application shows its state; a cancelled one may be sent again', () => {
  for (const status of ['PENDING', 'SCREENING', 'INVITED', 'OFFERED', 'REJECTED']) assert.deepEqual(cardApply(job(), me, [app(status)], 'APPROVED'), { sent: status })
  assert.equal(cardApply(job(), me, [app('CANCELLED')], 'APPROVED'), 'apply')
  assert.deepEqual(cardApply(job(), me, [app('PENDING')], 'NONE'), { sent: 'PENDING' })
})

test('while my applications load there is no button, so nobody applies twice', () => {
  assert.equal(cardApply(job(), me, undefined, 'APPROVED'), null)
})
