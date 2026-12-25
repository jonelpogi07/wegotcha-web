import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { SECTIONS } from '../src/lib/admin-nav.ts'

const read = (path: string) => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('every admin list has its own screen', () => {
  const page = read('src/pages/admin-page.tsx')
  for (const tab of [...SECTIONS.flatMap((s) => s.tabs.map((t) => t.id)), 'settings']) {
    assert.match(page, new RegExp(`case '${tab}':`), tab)
  }
})

test('the alert switch tells an admin what they get', () => {
  assert.match(read('src/pages/profile-section-page.tsx'), /new requests that wait for an admin/)
})

test('admin pages have one menu, not two', () => {
  assert.match(read('src/components/layout/app-shell.tsx'), /!isSubPage && !isAdminRoute && <BottomNav \/>/)
})
