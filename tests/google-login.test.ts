import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { isEmbeddedBrowser } from '../src/lib/google.ts'

test('browsers inside other apps are recognised, because Google refuses to log in there', () => {
  const chrome = 'Mozilla/5.0 (Linux; Android 15; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'
  assert.equal(isEmbeddedBrowser(chrome), false)
  assert.equal(isEmbeddedBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1'), false)
  assert.equal(isEmbeddedBrowser(chrome.replace('K)', 'K; wv)')), true)
  assert.equal(isEmbeddedBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/MessengerForiOS;FBAV/500.0]'), true)
})

test('the website may load Google login, and nothing wider than that', () => {
  const headers = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')).headers.flatMap((h: { headers: { key: string; value: string }[] }) => h.headers)
  const policy = Object.fromEntries(headers.find((h: { key: string }) => h.key === 'Content-Security-Policy').value.split('; ').map((p: string) => [p.split(' ')[0], p.split(' ').slice(1)]))
  assert.ok(policy['script-src'].includes('https://accounts.google.com/gsi/client'))
  assert.ok(policy['style-src'].includes('https://accounts.google.com/gsi/style'))
  assert.ok(policy['connect-src'].includes('https://accounts.google.com/gsi/'))
  assert.deepEqual(policy['frame-src'], ['https://accounts.google.com/gsi/'])
  assert.deepEqual(policy['frame-ancestors'], ["'none'"])
})
