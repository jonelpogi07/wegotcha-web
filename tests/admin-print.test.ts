import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const print = () => readFileSync(new URL('../src/components/admin/AdminNumbersPrint.tsx', import.meta.url), 'utf8')

test('the investor page only takes totals, so no person can appear on it', () => {
  const props = print().match(/type PrintProps = \{([^}]*)\}/)?.[1] ?? ''
  const names = [...props.matchAll(/^ {2}(\w+)\??:/gm)].map((m) => m[1]).sort()
  assert.deepEqual(names, ['buckets', 'compare', 'numbers', 'period'])
  assert.doesNotMatch(print(), /use-admin-api|services\/api|useAuth/)
})

test('the investor page shows areas only through the small-area rule', () => {
  assert.match(print(), /publicAreas\(numbers\.areas\)/)
  assert.equal([...print().matchAll(/numbers\.areas/g)].length, 1)
})
