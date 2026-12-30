import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'

const files = readdirSync('src', { recursive: true }).map((f) => `src/${String(f).replaceAll('\\', '/')}`).filter((f) => f.endsWith('.tsx'))

test('solid red buttons are only the last step in a pop-up', () => {
  const lastStep = ['confirm-dialog', 'delete-account-dialog', 'report-no-show-modal', 'chat-page', 'reason-dialog', 'stays-tab', 'AdminUsersTab', 'AdminTopUpsTab', 'AdminPartnerRidersTab', 'AdminIdChecksTab', 'AdminDisputesTab']
  const solid = files.filter((f) => readFileSync(f, 'utf8').includes('destructiveSolid') && !f.endsWith('ui/button.tsx'))
  assert.deepEqual(solid.map((f) => f.split('/').pop()!.replace('.tsx', '')).sort(), lastStep.sort())
})

test('no button paints its own red: it uses the shared styles', () => {
  const own = files.filter((f) => /<Button[^>]*className="[^"]*(bg-destructive|text-destructive(?!-ink))/.test(readFileSync(f, 'utf8')))
  assert.deepEqual(own, [])
})
