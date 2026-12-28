import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'

test('no native browser design: confirms, dropdowns, calendars and clocks are our own', () => {
  const files = readdirSync('src', { recursive: true }).map((f) => `src/${f}`).filter((f) => f.endsWith('.tsx'))
  const native = files.filter((f) => /window\.(confirm|alert|prompt)\(|<select\b|type="(date|time|datetime-local|month)"/.test(readFileSync(f, 'utf8')))
  assert.deepEqual(native, [])
})
