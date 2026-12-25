import assert from 'node:assert/strict'
import { test } from 'node:test'
import { HELP_FAQ } from '../src/lib/help-faq.ts'
import { HELP_TOPIC_IDS, matchHelp } from '../src/lib/help-match.ts'

const SURE: [string, string][] = [
  ['Paano mag top-up?', 'top-up'],
  ['how to topup gigcoins', 'top-up'],
  ['Bakit hindi pa verified ID ko?', 'verify-id'],
  ['bakit di pa approved ang ID ko', 'verify-id'],
  ['Where is my order?', 'track-order'],
  ['nasaan na order ko', 'track-order'],
  ['What is COD ONLINE?', 'payment'],
  ['paano mag-cancel ng order', 'cancel'],
  ['cancel my stay', 'downpayment'],
  ['stay refund', 'downpayment'],
  ['i forgot my password', 'password'],
  ['nakalimutan ko password ko', 'password'],
  ['paano maging rider', 'start-earning'],
  ['What are GigCoins', 'gigcoins'],
  ['magkano ang service fee', 'service-fee'],
  ['hindi sumipot yung gigster', 'no-show'],
  ['how do i delete my account', 'delete-account'],
  ['saan ilalagay ang gcash number ko', 'gcash'],
  ['ano yung QR code', 'qr-pin'],
  ['how do i verify my phone', 'verify-phone'],
]

test('common questions in English, Tagalog and Taglish go straight to the right topic', () => {
  for (const [question, topic] of SURE) {
    const found = matchHelp(question)
    assert.equal(found.topics[0], topic, question)
    assert.ok(found.sure, question)
  }
})

test('questions about something else find nothing', () => {
  for (const question of ['zzzz', '', '   ', '???', 'what is the weather today', 'sino ang presidente']) {
    assert.deepEqual(matchHelp(question), { topics: [], sure: false }, question)
  }
})

test('a vague question is not answered as if we were sure', () => {
  const found = matchHelp('hindi dumating ang code')
  assert.equal(found.sure, false)
  assert.ok(found.topics.includes('verify-phone') && found.topics.includes('email-code'))
})

test('refund and cancel alone are not answered with the order rules: stays and GigCoins differ', () => {
  for (const question of ['refund', 'nagcancel ako, may refund ba?', 'refund my GigCoins', 'i want to cancel the hotel booking']) {
    const found = matchHelp(question)
    assert.equal(found.sure, false, question)
    assert.ok(found.topics.includes('cancel'), question)
  }
  assert.ok(matchHelp('refund my GigCoins').topics.includes('gigcoins'))
})

test('every topic has one Help answer, and every Help answer can be found by its own question', () => {
  assert.deepEqual(HELP_FAQ.map((t) => t.id).sort(), [...HELP_TOPIC_IDS].sort())
  for (const t of HELP_FAQ) assert.equal(matchHelp(t.question).topics[0], t.id, t.question)
})
