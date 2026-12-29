import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

test('a scheduled gig card shows the date and time, not only "Scheduled"', () => {
  assert.match(read('src/components/job-card.tsx'), /<UrgencyBadge timing=\{job\.timing\} scheduledAt=\{job\.scheduledAt\}/)
  assert.match(read('src/components/badges.tsx'), /scheduledAt \? formatSchedule\(\{ timing, scheduledAt \}\) : t\('Scheduled'\)/)
})
