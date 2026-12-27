import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { settingsForm } from '../src/lib/admin-settings.ts'
import type { SystemSettingsDTO } from '../src/types/index.ts'

const dir = new URL('../src/components/admin/', import.meta.url)
const read = (name: string) => readFileSync(new URL(name, dir), 'utf8')

for (const name of ['AdminGigsTab', 'AdminApplicationsTab', 'AdminUsersTab', 'AdminDisputesTab', 'AdminTopUpsTab']) {
  test(`${name} shows rows on a phone and keeps its table for wide screens`, () => {
    const source = read(`${name}.tsx`)
    assert.match(source, /<ul className="[^"]*lg:hidden[^"]*">[\s\S]*?<AdminRow/)
    assert.match(source, /"hidden [^"]*lg:block[^"]*">\s*<table/)
  })
}

test('no admin text is smaller than 12 px', () => {
  for (const name of readdirSync(dir)) assert.doesNotMatch(read(name), /text-\[(?:10|11)px\]/, name)
})

test('settings load every switch, and a missing Count from date is sent as an empty one', () => {
  const saved = { countFrom: null, ridersEnabled: true, riderNearRequired: true, merchantsEnabled: false } as SystemSettingsDTO
  assert.equal(settingsForm(saved).countFrom, '')
  assert.equal(settingsForm({ ...saved, countFrom: '2027-01-10' }).countFrom, '2027-01-10')
  assert.equal(settingsForm(saved).ridersEnabled, true)
  assert.equal(settingsForm(saved).riderNearRequired, true)
  assert.match(read('AdminSettingsTab.tsx'), /onChange=\{\(countFrom\) => setForm\(\(current\) => \(\{ \.\.\.current, countFrom \}\)\)\}/)
})

test('suspending a person or a listing asks first', () => {
  const users = read('AdminUsersTab.tsx')
  assert.match(users, /onToggle=\{\(u\) => u\.enabled \? setSuspendTarget\(u\) : void toggleStatus\(u\)\}/)
  assert.match(users, /<ConfirmDialog\s+open=\{suspendTarget !== null\}/)
  const listings = read('AdminCatalogPartnersTab.tsx')
  assert.match(listings, /setTurnOff\(\{ partner, update: \{ isActive: false \} \}\)/)
  assert.match(listings, /setTurnOff\(\{ partner, update: \{ isVerified: false \} \}\)/)
  assert.match(listings, /<ConfirmDialog\s+open=\{turnOff !== null\}/)
  assert.doesNotMatch(listings, /window\.confirm/)
})

test('the admin page grows with its content, so the bottom bar never covers the last button', () => {
  const page = readFileSync(new URL('../src/pages/admin-page.tsx', import.meta.url), 'utf8')
  assert.match(page, /className="admin-page flex min-h-full shrink-0 grow flex-col/)
})

test('a list that could not load says so and offers Try again', () => {
  for (const name of ['Applications', 'CatalogPartners', 'Disputes', 'Gigs', 'Stays', 'Users', 'Reports', 'IdChecks', 'PartnerRiders']) {
    assert.match(read(`Admin${name}Tab.tsx`), /<EmptyState\s+title=(?:"|\{`)Could not load[^>]*onRetry=\{\(\) => /, name)
  }
  assert.match(read('AdminIdChecksTab.tsx'), /!isLoading && !error && items\.length === 0/)
  assert.match(read('AdminPartnerRidersTab.tsx'), /!isLoading && !error && riders\.length === 0/)
  assert.match(read('AdminCatalogPartnersTab.tsx'), /active: reviewFilter === 'SUSPENDED' \? false : reviewFilter === 'PENDING' \? true : undefined/)
})

test('Count from says it leaves out accounts as well as work', () => {
  assert.match(read('AdminSettingsTab.tsx'), /Accounts and work before this date are left out of Numbers/)
})

test('the PDF sets every colour it uses, so dark mode does not print dark boxes', () => {
  const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
  assert.match(css.split('.admin-print {')[2], /--muted: #/)
})

test('every page that settles something refreshes the To do count', () => {
  for (const name of ['CatalogPartners', 'Disputes', 'Orders', 'IdChecks', 'Phones', 'PartnerRiders', 'Reports']) {
    assert.match(read(`Admin${name}Tab.tsx`), /(?:mutate|globalMutate|refreshCount)\('\/admin\/overview'\)/, name)
  }
  assert.match(read('AdminTopUpsTab.tsx'), /await refreshAll\(\)/)
})
