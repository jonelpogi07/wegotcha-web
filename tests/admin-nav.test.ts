import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { SECTIONS, adminHref, readAdminUrl, sectionOf } from '../src/lib/admin-nav.ts'

const every = SECTIONS.flatMap((s) => s.tabs.map((t) => t.id))

test('every alert opens its own list', () => {
  for (const tab of ['ids', 'phones', 'topups', 'help', 'crashes', 'riders', 'merchants', 'services', 'properties', 'disputes']) {
    assert.equal(readAdminUrl(`?tab=${tab}`).tab, tab)
  }
})

test('an old, empty or made-up tab opens To do', () => {
  for (const search of ['', '?tab=', '?tab=overview', '?tab=nonsense', '?tab=constructor']) {
    assert.equal(readAdminUrl(search).tab, 'todo', search)
  }
})

test('five sections, each list in exactly one, never more than four choices', () => {
  assert.deepEqual(SECTIONS.map((s) => s.label), ['To do', 'Numbers', 'Activity', 'People', 'Listings'])
  assert.equal(new Set(every).size, every.length)
  for (const s of SECTIONS) {
    assert.ok(s.tabs.filter((t) => !t.queue).length <= 4, s.label)
    for (const t of s.tabs) assert.equal(sectionOf(t.id)?.id, s.id)
  }
  assert.equal(sectionOf('settings'), undefined)
})

test('a link keeps what to show', () => {
  assert.equal(adminHref('orders', 'check'), '/admin?tab=orders&show=check')
  assert.deepEqual(readAdminUrl('?tab=orders&show=check'), { tab: 'orders', show: 'check' })
  assert.equal(adminHref('todo'), '/admin?tab=todo')
})
