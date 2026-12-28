import assert from 'node:assert/strict'
import { test } from 'node:test'
import { startsSwipeDown, swipeCloses } from '../src/lib/swipe-close.ts'

test('a long pull or a quick flick down closes; a small pull does not', () => {
  assert.equal(swipeCloses(120, 0), true)
  assert.equal(swipeCloses(40, 0.8), true)
  assert.equal(swipeCloses(40, 0.1), false)
  assert.equal(swipeCloses(10, 2), false)
  assert.equal(swipeCloses(-200, -2), false)
})

test('only a mostly downward move counts as a swipe down', () => {
  assert.equal(startsSwipeDown(2, 12), true)
  assert.equal(startsSwipeDown(12, 12), false)
  assert.equal(startsSwipeDown(0, 3), false)
  assert.equal(startsSwipeDown(0, -20), false)
})
