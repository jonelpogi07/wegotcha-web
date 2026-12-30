import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addBusyButton, addHost, celebrate, closeBig, currentBig, currentMessage, done, forgetRow, hideMessage, isLeaving, isTopHost, justFinished, say } from '../src/lib/done.ts'

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

test('the working button ticks first, the message comes after', async () => {
  let ticked = false
  const remove = addBusyButton(() => { ticked = true })
  const finished = done('Pitch sent')
  assert.equal(ticked, true)
  assert.equal(currentMessage(), null)
  await finished
  remove()
  assert.equal(currentMessage(), null)
  await wait(200)
  assert.equal(currentMessage()?.title, 'Pitch sent')
  hideMessage()
})

test('without a working button there is no wait, and a new message replaces the old one', async () => {
  say('Saved')
  const first = currentMessage()?.id
  const start = Date.now()
  await done('Room deleted', { gone: true, row: 'room-1' })
  assert.ok(Date.now() - start < 100)
  assert.equal(isLeaving('room-1'), true)
  forgetRow('room-1')
  assert.equal(isLeaving('room-1'), false)
  await wait(200)
  assert.equal(currentMessage()?.gone, true)
  assert.notEqual(currentMessage()?.id, first)
  hideMessage()
})

test('a message taken back before it shows stays away', async () => {
  await done('Saved')
  hideMessage()
  await wait(200)
  assert.equal(currentMessage(), null)
})

test('the big pop-up stays until it is closed', async () => {
  await celebrate('Your gig is posted!')
  await wait(200)
  assert.equal(currentBig()?.title, 'Your gig is posted!')
  assert.equal(currentMessage(), null)
  closeBig()
  assert.equal(currentBig(), null)
})

test('only the newest host draws the message', () => {
  const page = {}
  const sheet = {}
  const removePage = addHost(page)
  const removeSheet = addHost(sheet)
  assert.deepEqual([isTopHost(page), isTopHost(sheet)], [false, true])
  removeSheet()
  assert.equal(isTopHost(page), true)
  removePage()
})

test('something the other person finished is told once, and never for old news', () => {
  let saved = ''
  const store = { read: () => saved, write: (value: string) => { saved = value } }
  assert.equal(justFinished(store, 'order:1', 'finished'), false)
  assert.equal(justFinished(store, 'order:1', 'waiting'), false)
  assert.equal(justFinished(store, 'order:12', 'finished'), false)
  assert.equal(justFinished(store, 'order:1', 'finished'), true)
  assert.equal(justFinished(store, 'order:1', 'finished'), false)
  justFinished(store, 'stay:2', 'waiting')
  assert.equal(justFinished(store, 'stay:2', 'over'), false)
  assert.equal(justFinished(store, 'stay:2', 'finished'), false)
})
