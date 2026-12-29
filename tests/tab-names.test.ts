import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { findExploreTabIntent, searchTermForTab } from '../src/lib/explore-search.ts'

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

test('the tabs are named Deliveries, Stores and Stays, and old links still work', () => {
  const tabs = read('src/pages/explore-page.tsx')
  assert.match(tabs, /id: 'orders', label: t\('Deliveries'\)/)
  assert.match(tabs, /id: 'merchant', label: t\('Stores'\)/)
  assert.match(tabs, /id: 'properties', label: t\('Stays'\)/)
})

test('help text uses the new tab names', () => {
  assert.doesNotMatch(read('src/lib/help-faq.ts'), /then (Merchant|Properties|Orders)\b/)
  assert.doesNotMatch(read('src/lib/tl.ts'), /Explore → Orders|Go to Orders/)
})

test('searching a new tab name opens that tab and shows everything in it', () => {
  for (const [word, tab] of [['deliveries', 'orders'], ['stores', 'merchant'], ['stays', 'properties']] as const) {
    const intent = findExploreTabIntent(word)
    assert.equal(intent?.tab, tab)
    assert.equal(searchTermForTab(word, intent!), '')
  }
})
