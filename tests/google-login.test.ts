import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { GOOGLE_CHANNEL, googleUrl, isEmbeddedBrowser, readGoogleAnswer } from '../src/lib/google.ts'

test('browsers inside other apps are recognised, because Google refuses to log in there', () => {
  const chrome = 'Mozilla/5.0 (Linux; Android 15; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'
  assert.equal(isEmbeddedBrowser(chrome), false)
  assert.equal(isEmbeddedBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1'), false)
  assert.equal(isEmbeddedBrowser(chrome.replace('K)', 'K; wv)')), true)
  assert.equal(isEmbeddedBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/MessengerForiOS;FBAV/500.0]'), true)
})

test("only Google's answer to the last tap is accepted", () => {
  const attempt = { state: 's1', nonce: 'n1' }
  const token = (nonce: string) => 'head.' + Buffer.from(JSON.stringify({ nonce, name: 'Niño' })).toString('base64url') + '.sign'
  assert.deepEqual(readGoogleAnswer(`#state=s1&id_token=${token('n1')}`, attempt), { idToken: token('n1') })
  assert.equal(readGoogleAnswer(`#state=other&id_token=${token('n1')}`, attempt), 'ignore')
  assert.equal(readGoogleAnswer(`#state=s1&id_token=${token('n1')}`, null), 'ignore')
  assert.equal(readGoogleAnswer('#state=s1&error=access_denied', attempt), 'ignore')
  assert.equal(readGoogleAnswer(`#state=s1&id_token=${token('n2')}`, attempt), 'failed')
  assert.equal(readGoogleAnswer('#state=s1', attempt), 'failed')
})

test('Google sends people back to a page that exists and answers on the same channel', () => {
  const back = new URL(new URL(googleUrl({ state: 's1', nonce: 'n1' }, 'https://wegotcha.vercel.app')).searchParams.get('redirect_uri')!)
  assert.ok(readFileSync(new URL('../public' + back.pathname, import.meta.url), 'utf8').includes(`BroadcastChannel('${GOOGLE_CHANNEL}')`))
})

test('the website runs no script and shows no frame from Google', () => {
  assert.doesNotMatch(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'), /accounts\.google/)
})
