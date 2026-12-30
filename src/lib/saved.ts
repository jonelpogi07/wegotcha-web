// No `@/` imports at runtime: node --test cannot resolve the alias. The website and the app keep the same copy.
import type { FavoriteDTO, SavedKind } from '@/types'

export function isSaved(list: FavoriteDTO[] | undefined, kind: SavedKind, id: number): boolean {
  return list?.some((f) => f.kind === kind && f.id === id) ?? false
}

/** The saved list as it will be after a tap, shown before the server answers. */
export function toggleSaved(list: FavoriteDTO[], kind: SavedKind, id: number, name: string): FavoriteDTO[] {
  if (isSaved(list, kind, id)) return list.filter((f) => f.kind !== kind || f.id !== id)
  return [{ kind, id, name, image: null, area: null, ratingAverage: null, ratingCount: null, amount: null, open: true }, ...list]
}

/** With the Saved filter on, only what is saved right now, so a card leaves as soon as its bookmark is tapped off. */
export function onlySaved<T extends { id: number }>(items: T[], on: boolean, kind: SavedKind, list: FavoriteDTO[] | undefined): T[] {
  return on && list ? items.filter((item) => isSaved(list, kind, item.id)) : items
}
