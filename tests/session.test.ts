import assert from 'node:assert/strict'
import { test } from 'node:test'
import { READ_TIMEOUT, reloadForUpdate, requestTimeout, safeRedirect, stillConnecting } from '../src/lib/session.ts'
import { ApiError } from '../src/services/token.ts'

test('a sleeping server or no internet does not end the login', () => {
  for (const status of [0, 408, 429, 500, 502, 503]) assert.equal(stillConnecting('token', null, new ApiError(status, 'x')), true, String(status))
  assert.equal(stillConnecting('token', null, undefined), false) // the first try has not failed
  assert.equal(stillConnecting('token', { id: 1 }, new ApiError(0, 'x')), false)
  assert.equal(stillConnecting(null, null, new ApiError(0, 'x')), false)
  for (const status of [401, 403, 404]) assert.equal(stillConnecting('token', null, new ApiError(status, 'x')), false, String(status))
})

test('saving waits longer than reading, so a slow save is not tried twice', () => {
  assert.equal(requestTimeout('get', READ_TIMEOUT), 15_000)
  assert.equal(requestTimeout(undefined, READ_TIMEOUT), 15_000)
  assert.equal(requestTimeout('post', READ_TIMEOUT), 60_000)
  assert.equal(requestTimeout('DELETE', READ_TIMEOUT), 60_000)
  assert.equal(requestTimeout('post', 120_000), 120_000) // the caller chose its own
  assert.equal(requestTimeout('post', 10_000), 10_000)
})

test('after login only pages of this website open', () => {
  assert.equal(safeRedirect('/jobs/5?tab=a'), '/jobs/5?tab=a')
  for (const bad of [null, '', 'https://bad.example', '//bad.example', '/\\\\bad.example', 'javascript:alert(1)']) assert.equal(safeRedirect(bad), '/explore', String(bad))
})

test('a new version never reloads the page in the middle of a task', () => {
  assert.equal(reloadForUpdate(false, 0), true) // nothing touched yet
  assert.equal(reloadForUpdate(true, 0), false)
  assert.equal(reloadForUpdate(true, 60_000), false) // took a photo
  assert.equal(reloadForUpdate(true, 31 * 60_000), true) // came back much later
})
