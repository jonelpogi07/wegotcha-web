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
  const saved = { countFrom: null, ridersEnabled: true, merchantsEnabled: false } as SystemSettingsDTO
  assert.equal(settingsForm(saved).countFrom, '')
  assert.equal(settingsForm({ ...saved, countFrom: '2027-01-10' }).countFrom, '2027-01-10')
  assert.equal(settingsForm(saved).ridersEnabled, true)
  assert.match(read('AdminSettingsTab.tsx'), /onChange=\{\(countFrom\) => setForm\(\(current\) => \(\{ \.\.\.current, countFrom \}\)\)\}/)
})
