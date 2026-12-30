import { test } from 'node:test'
import assert from 'node:assert/strict'
import { canCollapseHeader, nextCollapse, pageOffset } from '../src/lib/header-collapse.ts'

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
