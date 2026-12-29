import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groupNotifications } from '../src/lib/notification-groups.ts'

const now = Date.parse('2026-12-30T12:00:00+08:00')
const n = (id: number, createdAt: string) => ({ id, createdAt })

test('notifications from the last 24 hours are New, the rest are Earlier, in the same order', () => {
  const groups = groupNotifications([n(1, '2026-12-30T11:59:00'), n(2, '2026-12-29T12:01:00'), n(3, '2026-12-29T11:59:00')], now)
  assert.deepEqual(groups.map((g) => [g.title, g.items.map((i) => i.id)]), [['New', [1, 2]], ['Earlier', [3]]])
})

test('an empty group is left out', () => {
  assert.deepEqual(groupNotifications([n(1, '2026-12-01T08:00:00')], now).map((g) => g.title), ['Earlier'])
  assert.deepEqual(groupNotifications([], now), [])
})
