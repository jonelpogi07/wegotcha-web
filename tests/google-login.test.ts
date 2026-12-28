import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { goToGoogle, isEmbeddedBrowser, readGoogleAnswer, takeGoogleAnswer } from '../src/lib/google.ts'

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

test('one login goes to Google and comes back to the same page, and its answer works once', () => {
  const store = new Map<string, string>()
  const went: string[] = []
  const sessionStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  }
  const page = { origin: 'https://wegotcha.vercel.app', pathname: '/login', search: '?redirect=/wallet', assign: (u: string) => void went.push(u) }
  Object.assign(globalThis, { sessionStorage, window: { location: page } })

  goToGoogle()
  const sent = new URL(went[0]).searchParams
  const returnPage = readFileSync(new URL('../public' + new URL(sent.get('redirect_uri')!).pathname, import.meta.url), 'utf8')
  const token = 'head.' + Buffer.from(JSON.stringify({ nonce: sent.get('nonce') })).toString('base64url') + '.sign'
  const hash = `#state=${sent.get('state')}&id_token=${token}`
  new Function('location', 'sessionStorage', returnPage.match(/<script>([^]*)<\/script>/)![1])({ hash, replace: (u: string) => void went.push(u) }, sessionStorage)

  assert.equal(went[1], '/login?redirect=/wallet')
  assert.deepEqual(takeGoogleAnswer(), { idToken: token })
  assert.equal(takeGoogleAnswer(), 'ignore')
})

test('the website runs no script and shows no frame from Google', () => {
  assert.doesNotMatch(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'), /accounts\.google/)
})
