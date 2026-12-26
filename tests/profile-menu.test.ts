import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { profileMenu } from '../src/lib/profile-menu.ts'

const at = (path: string) => new URL('../' + path, import.meta.url)
const read = (path: string) => readFileSync(at(path), 'utf8')

test('a user sees eleven rows, businesses first and help last', () => {
  assert.deepEqual(profileMenu({ admin: false }).map((r) => r.title), [
    'My businesses', 'Saved places', 'Invites and promo codes', 'Earnings and schedule', 'My gigster work', 'GCash account', 'Reviews', 'Contact and home location', 'Settings', 'Account and security', 'Ask wegotcha',
  ])
})

test('an admin sees only the pages an admin can use', () => {
  assert.deepEqual(profileMenu({ admin: true }).map((r) => r.title), ['Contact', 'Settings', 'Account and security'])
})

test('My businesses names what the person already has', () => {
  assert.equal(profileMenu({ admin: false, businesses: ['Anupul Bakery', 'Rider'] })[0].detail, 'Anupul Bakery, Rider')
  assert.match(profileMenu({ admin: false })[0].detail, /Store/)
})

test('every row opens a page that exists', () => {
  const page = read('src/pages/profile-section-page.tsx')
  for (const { id } of profileMenu({ admin: false }).filter((r) => !r.to)) assert.match(page, new RegExp(`case '${id}':`), id)
  assert.match(read('src/App.tsx'), /path: '\/profile\/:section'/)
  assert.match(read('src/App.tsx'), /path: '\/help\/ask'/)
})

test('the menu page no longer holds the long sections', () => {
  assert.doesNotMatch(read('src/pages/profile-page.tsx'), /MyGigsterServices|HomeLocationSection|PushNotificationSetting|BlockedUsersList/)
})
