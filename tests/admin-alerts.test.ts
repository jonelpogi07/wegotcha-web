import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (path: string) => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('an admin alert opens the tab it is about', () => {
  const page = read('src/pages/admin-page.tsx')
  const list = page.match(/ALERT_TABS = \[([^\]]*)\]/)?.[1] ?? ''
  for (const tab of ['ids', 'phones', 'topups', 'riders', 'merchants', 'services', 'properties', 'disputes']) {
    assert.ok(list.includes(`'${tab}'`), tab)
    assert.ok(page.includes(`<TabsContent value="${tab}">`), tab)
  }
})

test('the alert switch tells an admin what they get', () => {
  assert.match(read('src/pages/profile-page.tsx'), /new requests that wait for an admin/)
})
