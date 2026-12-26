import assert from 'node:assert/strict'
import { test } from 'node:test'
import { invitePath, inviteReward, inviteText, readInviteCode } from '../src/lib/invite.ts'

test('the reward names only who gets something', () => {
  assert.equal(inviteReward(20, 20), 'You both get 20 GigCoins')
  assert.equal(inviteReward(30, 20), 'You get 30 GigCoins and your friend gets 20')
  assert.equal(inviteReward(30, 0), 'You get 30 GigCoins')
  assert.equal(inviteReward(0, 20), 'Your friend gets 20 GigCoins')
})

test('a link carries the code and a strange one is ignored', () => {
  assert.equal(readInviteCode(invitePath('LX2A9').split('/')[2]), 'LX2A9')
  assert.equal(readInviteCode('lx2a9'), 'LX2A9')
  assert.equal(readInviteCode('<b>'), null)
  assert.equal(readInviteCode(undefined), null)
  assert.match(inviteText('LX2A9'), /LX2A9/)
})
