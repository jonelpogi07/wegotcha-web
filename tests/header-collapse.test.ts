import { test } from 'node:test'
import assert from 'node:assert/strict'
import { canCollapseHeader, dragTranslation, nextCollapse, pageOffset, swipeDirection, swipeTarget } from '../src/lib/header-collapse.ts'

const start = { collapsed: false, lastY: 0, downTotal: 0 }

test('hides after 45px down once past the hidden space, with room to scroll', () => {
  let s = nextCollapse(start, 200, 100)
  assert.equal(s.collapsed, true)
  s = nextCollapse({ ...start, lastY: 200 }, 230, 100) // only 30 down
  assert.equal(s.collapsed, false)
  assert.equal(s.downTotal, 30)
})

test('short feeds that scroll past the threshold still collapse', () => {
  assert.equal(nextCollapse(start, 200, 100).collapsed, true)
  assert.equal(canCollapseHeader(300, 100, 80), false)
  assert.equal(canCollapseHeader(1000, 100, 80), true)
})

test('scrolling up reveals only near the top', () => {
  const hidden = { collapsed: true, lastY: 500, downTotal: 0 }
  assert.equal(nextCollapse(hidden, 400, 100).collapsed, true)
  assert.equal(nextCollapse({ ...hidden, lastY: 120 }, 70, 100).collapsed, false)
})

test('a hidden header stays hidden deeper in the feed and returns only near the top', () => {
  const hidden = { collapsed: true, lastY: 300, downTotal: 0 }
  assert.equal(nextCollapse(hidden, 200, 100).collapsed, true)
  assert.equal(nextCollapse(hidden, 50, 100).collapsed, false)
})

test('a tab opened while the header is hidden starts right under the tabs, never at an empty gap', () => {
  assert.equal(pageOffset(0, true, 210), 210) // never scrolled: skip the space the hidden header left
  assert.equal(pageOffset(900, true, 210), 900) // left deeper in the feed: back to that place
  assert.equal(pageOffset(0, false, 210), 0) // header showing: from the top
})

test('on such a tab a small pull down brings the header back, resting there does not', () => {
  const landed = { collapsed: true, lastY: 210, downTotal: 0 }
  assert.equal(nextCollapse(landed, 210, 110).collapsed, true)
  assert.equal(nextCollapse(landed, 185, 110).collapsed, false)
  assert.equal(nextCollapse(landed, 300, 110).collapsed, true)
})

test('the header does not hide where the smallest pull would bring it straight back', () => {
  assert.equal(nextCollapse(start, 120, 110).collapsed, false)
  for (let y = 0; y < 400; y++) {
    const s = nextCollapse(start, y, 110)
    if (s.collapsed) assert.equal(nextCollapse(s, y - 1, 110).collapsed, true, `springs back at ${y}`)
  }
  assert.equal(nextCollapse(start, 210, 110).collapsed, true)
})

test('swipe needs 30px (or a quick flick) and dominance over vertical; left goes to next tab', () => {
  assert.equal(swipeDirection(-80, 10), 1)
  assert.equal(swipeDirection(80, 10), -1)
  assert.equal(swipeDirection(-20, 0), 0)
  assert.equal(swipeDirection(-40, 50), 0)
  assert.equal(swipeDirection(-20, 5, -0.8), 1)
  assert.equal(swipeDirection(-60, 20), 1)
})

test('swipeTarget commits a real swipe toward an existing neighbour and springs back otherwise', () => {
  const both = () => true
  assert.equal(swipeTarget(-80, 5, 0, both), 1)
  assert.equal(swipeTarget(80, 5, 0, both), -1)
  assert.equal(swipeTarget(-20, 2, 0.8, both), 1) // quick flick
  assert.equal(swipeTarget(-10, 2, 0.1, both), 0) // too short and slow
  assert.equal(swipeTarget(-80, 5, 0, (d) => d === -1), 0) // last tab: nothing to the right
  assert.equal(dragTranslation(-100, 400, true), -100)
  assert.equal(dragTranslation(-100, 400, false), -25)
  assert.equal(dragTranslation(900, 400, true), 400)
})
