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
