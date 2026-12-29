import { parseManilaDateTime } from './date-time.ts'

const DAY = 24 * 60 * 60 * 1000

/** New = the last 24 hours, Earlier = the rest. By time, not by read, so a row never jumps while someone reads the list. */
export function groupNotifications<N extends { createdAt: string }>(list: readonly N[], now = Date.now()): { title: 'New' | 'Earlier'; items: N[] }[] {
  const isNew = (n: N) => now - (parseManilaDateTime(n.createdAt)?.getTime() ?? 0) < DAY
  return [
    { title: 'New' as const, items: list.filter(isNew) },
    { title: 'Earlier' as const, items: list.filter((n) => !isNew(n)) },
  ].filter((group) => group.items.length > 0)
}
