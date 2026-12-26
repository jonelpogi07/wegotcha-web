import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { todoRows } from '../src/lib/admin-todo.ts'

const waiting = (counts: Record<string, number>) => todoRows(counts as never)

test('rows keep their order and hide empty ones', () => {
  const { waiting: rows, clear, total } = waiting({
    pendingProperties: 1, pendingMerchants: 2, pendingTopups: 3, pendingIdChecks: 4, ordersToCheck: 5, pendingDisputes: 6, pendingRiders: 0,
  })
  assert.deepEqual(rows.map((r) => [r.label, r.count, r.tab]), [
    ['Problems to solve', 6, 'disputes'],
    ['Orders to check', 5, 'orders'],
    ['IDs to check', 4, 'ids'],
    ['Top-ups to approve', 3, 'topups'],
    ['Stores to review', 2, 'merchants'],
    ['Properties to review', 1, 'properties'],
  ])
  assert.deepEqual(clear.map((r) => [r.name, r.tab]), [['Phone codes', 'phones'], ['Help messages', 'help'], ['Riders', 'riders'], ['Services', 'services'], ['App problems', 'crashes']])
  assert.equal(total, 21)
})

test('problems add disputes and complaints', () => {
  const [row] = waiting({ pendingDisputes: 2, pendingComplaints: 3 }).waiting
  assert.equal(row.count, 5)
  assert.equal(row.tab, 'disputes')
})

test('problems open complaints when only complaints wait', () => {
  assert.equal(waiting({ pendingComplaints: 3 }).waiting[0].tab, 'reports')
})

test('problems open the appeals when only appeals are left', () => {
  assert.equal(waiting({ pendingDisputes: 3, pendingAppealsCount: 1 }).waiting[0].show, 'PENDING')
  assert.equal(waiting({ pendingDisputes: 1, pendingAppealsCount: 1 }).waiting[0].show, 'APPEALED')
})

test('nothing waiting gives total zero, also when a count is missing', () => {
  const { waiting: rows, clear, total } = waiting({})
  assert.equal(total, 0)
  assert.equal(rows.length, 0)
  assert.equal(clear.length, 11)
})

test('every list can be opened from To do, also when nothing waits in it', () => {
  const source = readFileSync(new URL('../src/components/admin/AdminTodoTab.tsx', import.meta.url), 'utf8')
  assert.doesNotMatch(source, /waiting\.length === 0\) \{\s*return/)
  assert.match(source, /clear\.map\(\(row\) => \([\s\S]*?onOpen\(row\.tab\)/)
})

test('only To do polls the heavy overview often', () => {
  const source = readFileSync(new URL('../src/components/admin/AdminNav.tsx', import.meta.url), 'utf8')
  assert.match(source, /useAdminOverview\(tab === 'todo'\)/)
})
