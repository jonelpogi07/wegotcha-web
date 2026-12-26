import assert from 'node:assert/strict'
import { test } from 'node:test'
import { businessKindOf, ownersMoney, staffPath, workPath } from '../src/lib/staff.ts'

test('links from alerts open the right business', () => {
  assert.equal(workPath('PROPERTY', 8), '/work/property/8')
  assert.equal(staffPath('MERCHANT', 13), '/staff/merchant/13')
  assert.equal(businessKindOf('service'), 'SERVICE')
  assert.equal(businessKindOf('admin'), null)
  assert.equal(businessKindOf(undefined), null)
})

test('staff read about the owner\'s money, not their own', () => {
  assert.equal(ownersMoney('Look for it in your GCash before you answer.'), "Look for it in the owner's GCash before you answer.")
  assert.equal(ownersMoney('deducted from your GigCoins on delivery'), "deducted from the owner's GigCoins on delivery")
})
