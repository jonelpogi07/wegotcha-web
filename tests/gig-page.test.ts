import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (path: string) => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('an open gig page keeps itself up to date', () => {
  const hook = read('src/hooks/use-api.ts').match(/export function useJob\([\s\S]*?\n}/)?.[0] ?? ''
  assert.match(hook, /refreshInterval/)
})

test('the gig page asks for the ID before the pitch, and leads the owner to the applicants', () => {
  const page = read('src/pages/job-details-page.tsx')
  assert.match(page, /idCheck\.status !== 'APPROVED'\) return <IdCheckNote \/>/)
  assert.match(page, /explore\?tab=gigs&pill=mine&gig=/)
})

test('a hidden tab does not stop a page from refreshing for good', () => {
  // SWR ends the polling when the interval is 0; it already skips hidden tabs by itself.
  for (const file of ['src/hooks/use-api.ts', 'src/hooks/use-admin-api.ts']) {
    assert.deepEqual(read(file).split('\n').filter((line) => /document\.hidden/.test(line) && /\? 0|: 0/.test(line)), [], file)
  }
})
