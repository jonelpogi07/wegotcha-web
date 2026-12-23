import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (path: string) => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('a person with no saved barangay never shows as "null, null"', () => {
  for (const file of ['src/pages/job-details-page.tsx', 'src/components/gigster/gigster-card.tsx', 'src/components/gigster/gigster-detail-sheet.tsx']) {
    assert.doesNotMatch(read(file), /(poster|gigster)\.barangay\}, /, file)
  }
})

test('the rider sees the number of the client', () => {
  assert.match(read('src/components/rider-order/rider-order-page.tsx'), /order\.clientPhone \?/)
})

test('the number and ID pages update by themselves while the user waits', () => {
  const hooks = read('src/hooks/use-api.ts')
  assert.match(hooks, /phoneCheck\.mine\(\), \{[^}]*data\?\.status === 'REQUESTED' && ![\w.()]+ \? 5_000 : 0/)
  assert.match(hooks, /idCheck\.mine\(\), \{[^}]*data\?\.status === 'PENDING' \? liveRefreshInterval\(\) : 0/)
})
