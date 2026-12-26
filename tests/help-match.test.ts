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
  ['paano mag report ng rider', 'report-block'],
  ['naloko ako ng seller', 'report-block'],
  ['how do i become a host', 'start-earning'],
  ['mali ang order na dumating', 'wrong-order'],
  ['kulang ang order ko', 'wrong-order'],
  ['i received the wrong item', 'wrong-order'],
  ['hindi nagbayad ang client', 'not-paid'],
  ['the client did not pay me', 'not-paid'],
  ['how do i add products to my store', 'manage-store'],
  ['paano magdagdag ng product', 'manage-store'],
  ['bakit pending pa ang store ko', 'approval'],
  ['how to edit my gig', 'edit-gig'],
  ['paano burahin ang gig ko', 'edit-gig'],
  ['is this app free', 'who-can-use'],
  ['ilang taon pwede gumamit', 'who-can-use'],
  ['pwede ba 2 accounts', 'who-can-use'],
  ['paano mag log out', 'app-settings'],
  ['how to use dark mode', 'app-settings'],
  ['how do i update the app', 'app-settings'],
  ['how do i pay the gigster', 'payment'],
  ['paano magbayad sa hotel', 'payment'],
  ['wala akong gigcoins pwede ba mag apply', 'gigcoins'],
  ['bakit nabawasan ang gigcoins ko', 'gigcoins'],
  ['paano umorder ng pagkain', 'order-store'],
  ['how do i order food', 'order-store'],
  ['magkano ang delivery fee', 'delivery-fee'],
  ['how much is delivery', 'delivery-fee'],
  ['paano mag post ng gig', 'post-gig'],
  ['how do i post a job', 'post-gig'],
  ['bakit nagsara ang gig ko', 'gig-closed'],
  ['walang nag-apply sa gig ko', 'no-applicants'],
  ['how do i hire someone', 'hire'],
  ['paano mag book ng gigster', 'hire'],
  ['paano mag apply sa gig', 'apply-gig'],
  ['how to apply for a gig', 'apply-gig'],
  ['paano mag book ng cleaning service', 'book-service'],
  ['kailangan ko ng tubero', 'book-service'],
  ['how do i book a room', 'book-stay'],
  ['paano mag book ng resort', 'book-stay'],
  ['paano mag rate ng rider', 'reviews'],
  ['how to leave a review', 'reviews'],
  ['bakit walang notification', 'notifications'],
  ['di ako nakakatanggap ng notif', 'notifications'],
  ['bakit di ako maka chat', 'chat'],
  ['paano palitan ang pangalan ko', 'edit-profile'],
  ['change my email', 'edit-profile'],
  ['how to change my address', 'home-location'],
  ['mali ang location ko', 'home-location'],
  ['i want to talk to a real person', 'support'],
  ['gusto kong makausap ang admin', 'support'],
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
  for (const t of HELP_FAQ) assert.deepEqual([matchHelp(t.question).topics[0], matchHelp(t.question).sure], [t.id, true], t.question)
})
