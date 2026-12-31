import { t } from './t.ts'
import { formatManilaDateTime } from './date-time.ts'

/** Signed change to the balance; a deduction is negative. */
export function coinsText(coins: number): string {
  return `${coins > 0 ? '+' : ''}${coins} ${Math.abs(coins) === 1 ? t('GigCoin') : t('GigCoins')}`
}

export function requestDate(value: string | null | undefined): string {
  return formatManilaDateTime(value, { month: 'short', day: 'numeric', year: 'numeric' })
}

/** Newest first, one row per id (first occurrence wins). */
export function dedupeById<T extends { id: number; createdAt?: string | null }>(items: T[]): T[] {
  const seen = new Set<number>()
  const out: T[] = []
  for (const item of items) {
    if (seen.has(item.id)) continue
    seen.add(item.id)
    out.push(item)
  }
  return out.sort((a, b) => b.id - a.id)
}
