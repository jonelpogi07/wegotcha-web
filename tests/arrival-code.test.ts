import { test } from 'node:test'
import assert from 'node:assert/strict'
import { disputeLine, pinFromQr, qrText } from '../src/lib/arrival-code.ts'

test('aScannedCodeGivesItsPinOnlyForTheSameMeeting', () => {
  const text = qrText('DELIVERY', 51, '0042')
  assert.equal(pinFromQr(text, 'DELIVERY', 51), '0042')
  assert.equal(pinFromQr(text, 'PICKUP', 51), null)
  assert.equal(pinFromQr(text, 'DELIVERY', 5), null)
  assert.equal(pinFromQr('https://example.com', 'DELIVERY', 51), null)
  assert.equal(pinFromQr('wegotcha:DELIVERY:51:42', 'DELIVERY', 51), null)
})

test('aReportShowsOnlyWhileTheOrderIsOpen', () => {
  assert.match(disputeLine({ status: 'READY_FOR_PICKUP', flagReason: 'STORE_NOT_THERE' }) ?? '', /store was not there/)
  assert.equal(disputeLine({ status: 'PICKED_UP', flagReason: 'STALE' }), null)
  assert.equal(disputeLine({ status: 'PICKED_UP', flagReason: null }), null)
  assert.equal(disputeLine({ status: 'CANCELLED', flagReason: 'CLIENT_NOT_THERE' }), null)
})
