import { t } from './t.ts'
type Item = { productId: number; productName: string; quantity: number; notes?: string | null }
type Product = { id: number; inStock: boolean }

/** Fills the basket from an old order. Prices come from the store page, so they are today's. `missing` cannot be bought now. */
export function refillBasket(items: Item[], products: Product[]) {
  const selection: Record<number, { quantity: number; notes: string }> = {}
  const missing: string[] = []
  for (const item of items) {
    if (products.some((p) => p.id === item.productId && p.inStock)) selection[item.productId] = { quantity: item.quantity, notes: item.notes ?? '' }
    else missing.push(item.productName)
  }
  return { selection, missing }
}

export function refillNote(missing: string[]): string {
  const base = t('Filled from your old order at today\'s prices. Check it before you order.')
  return missing.length ? t('{0} Not available now: {1}.', base, missing.join(', ')) : base
}
