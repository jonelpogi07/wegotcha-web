import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { tooEasy } from '../src/lib/easy-password.ts'

// The same examples as the server and the phone app.
const examples: Record<'easy' | 'fine', [string, ...(string | null)[]][]> =
  JSON.parse(readFileSync(new URL('./password-examples.json', import.meta.url), 'utf8'))

test('easy passwords are refused', () => {
  for (const [password, ...personal] of examples.easy) assert.equal(tooEasy(password, personal), true, password)
})

test('good passwords are accepted', () => {
  for (const [password, ...personal] of examples.fine) assert.equal(tooEasy(password, personal), false, password)
})
