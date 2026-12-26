import assert from 'node:assert/strict'
import { test } from 'node:test'
import { worthSending } from '../src/lib/crash-report.ts'

test('only real mistakes in our code are sent to the admin', () => {
  assert.equal(worthSending(new TypeError("Cannot read properties of undefined (reading 'id')")), true)
  assert.equal(worthSending(new TypeError('Failed to fetch')), false)
  assert.equal(worthSending(new Error('ResizeObserver loop completed with undelivered notifications.')), false)
  assert.equal(worthSending(Object.assign(new Error('Email exists'), { status: 409 })), false)
  assert.equal(worthSending('text'), false)
  assert.equal(worthSending(undefined), false)
})
