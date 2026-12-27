import { t } from './t.ts'
// Search ranking, the same file in the app and the website. No `@/` imports: node --test cannot resolve the alias.

/** Lower case without accents; symbols stay. */
const foldText = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

export function normalizeSearchText(value: string) {
  return foldText(value)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

function compactSearchText(value: string) {
  return normalizeSearchText(value).replace(/\s/g, '')
}

function normalizePhoneticSearchText(value: string) {
  return compactSearchText(value)
    .replace(/ck/g, 'k')
    .replace(/y/g, 'i')
    .replace(/(.)\1+/g, '$1')
}

function getEditDistance(left: string, right: string, maxDistance: number) {
  const tooFar = maxDistance + 1
  if (Math.abs(left.length - right.length) > maxDistance) return tooFar
  let previous = Array.from({ length: right.length + 1 }, (_value, index) => index <= maxDistance ? index : tooFar)
  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    const current = Array.from({ length: right.length + 1 }, () => tooFar)
    if (leftIndex <= maxDistance) current[0] = leftIndex
    const start = Math.max(1, leftIndex - maxDistance)
    const end = Math.min(right.length, leftIndex + maxDistance)
    for (let rightIndex = start; rightIndex <= end; rightIndex += 1) {
      current[rightIndex] = Math.min(
        current[rightIndex - 1] + 1,
        previous[rightIndex] + 1,
        previous[rightIndex - 1] + (left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1),
      )
    }
    previous = current
  }
  return previous[right.length]
}

export type SearchMode = 'none' | 'exact' | 'closest' | 'fallback'

export interface SearchMatch {
  score: number
  isFuzzy: boolean
}

export function getSearchMatchScore(query: string, fields: readonly (string | null | undefined)[]): SearchMatch | null {
  const typed = foldText(query)
  if (!typed) return { score: 0, isFuzzy: false }
  const normalizedQuery = normalizeSearchText(query)
  // "_" is part of a name (upaya_), and a symbol alone has no letters to compare: look for the text as typed.
  const literal = typed.includes('_') || !normalizedQuery
  if (literal && fields.some((field) => field && foldText(field).includes(typed))) return { score: 3000, isFuzzy: false }
  if (!normalizedQuery) return null
  const words = normalizedQuery.split(' ')
  const normalizedFields = fields
    .filter((field): field is string => Boolean(field))
    .map(normalizeSearchText)
    .filter(Boolean)
  const tokens = normalizedFields.flatMap((field) => field.split(' '))
  const compactQuery = compactSearchText(query)
  const compactFields = normalizedFields.map((field) => field.replace(/\s/g, ''))
  if (compactFields.some((field) => field.includes(compactQuery))) {
    return { score: 2000 + compactQuery.length, isFuzzy: literal }
  }

  const phoneticQuery = normalizePhoneticSearchText(query)
  const phoneticFields = normalizedFields.map(normalizePhoneticSearchText)
  if (phoneticFields.some((field) => field.includes(phoneticQuery))) {
    return { score: 1500 + phoneticQuery.length, isFuzzy: true }
  }

  let score = 0
  let isFuzzy = literal

  for (const word of words) {
    if (normalizedFields.some((field) => field.includes(word))) {
      score += 1000
      continue
    }
    if (word.length < 4) return null

    const phoneticWord = normalizePhoneticSearchText(word)
    if (tokens.some((token) => normalizePhoneticSearchText(token).includes(phoneticWord))) {
      score += 500
      isFuzzy = true
      continue
    }

    if (phoneticWord.length < 4) return null // "zzzz" shortens to "z", one letter away from any "a"
    const maxDistance = word.length <= 5 ? 1 : 2
    const bestDistance = tokens.reduce((best, token) => {
      const phoneticToken = normalizePhoneticSearchText(token)
      if (Math.abs(phoneticToken.length - phoneticWord.length) > maxDistance) return best
      return Math.min(best, getEditDistance(phoneticWord, phoneticToken, maxDistance))
    }, maxDistance + 1)
    if (bestDistance > maxDistance) return null
    score += 100 - bestDistance * 10
    isFuzzy = true
  }
  return { score, isFuzzy }
}

export function mergeSearchResults<T extends { id: number }>(...groups: readonly (readonly T[])[]) {
  const results = new Map<number, T>()
  for (const group of groups) {
    for (const item of group) {
      if (!results.has(item.id)) results.set(item.id, item)
    }
  }
  return [...results.values()]
}

export function filterAndRankSearchResults<T>(
  items: readonly T[],
  query: string,
  getFields: (item: T) => readonly (string | null | undefined)[],
  fallbackItems: readonly T[] = [],
) {
  if (!query) return { items: [...items], mode: 'none' as const }
  const collectMatches = (source: readonly T[]) => {
    const exact: { item: T; index: number; score: number }[] = []
    const fuzzy: { item: T; index: number; score: number }[] = []
    source.forEach((item, index) => {
      const match = getSearchMatchScore(query, getFields(item))
      if (!match) return
      const result = { item, index, score: match.score }
      if (match.isFuzzy) fuzzy.push(result)
      else exact.push(result)
    })
    return { exact, fuzzy }
  }
  const sortMatches = (matches: { item: T; index: number; score: number }[]) => matches
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ item }) => item)
  const scopedMatches = collectMatches(items)
  if (scopedMatches.exact.length > 0) {
    return { items: sortMatches(scopedMatches.exact), mode: 'exact' as const }
  }
  if (scopedMatches.fuzzy.length > 0) {
    return { items: sortMatches(scopedMatches.fuzzy), mode: 'closest' as const }
  }
  const broaderMatches = collectMatches(fallbackItems)
  const broadMatches = [...broaderMatches.exact, ...broaderMatches.fuzzy]
  if (broadMatches.length > 0) {
    return { items: sortMatches(broadMatches), mode: 'closest' as const }
  }
  return {
    items: [...fallbackItems],
    mode: fallbackItems.length > 0 ? 'fallback' as const : 'none' as const,
  }
}

export function getSearchNotice(mode: SearchMode, query: string, availableLabel: string) {
  if (mode === 'closest') return t('Showing closest matches for "{0}"', query.trim())
  if (mode === 'fallback') return t('No exact matches for "{0}" — showing available {1}', query.trim(), availableLabel)
  return null
}

/** The products a customer sees while typing in a store. A small typo still finds the product. */
export function searchProducts<T extends { name: string; description?: string | null }>(products: readonly T[], query: string): T[] {
  return query.trim() ? products.filter((p) => getSearchMatchScore(query, [p.name, p.description]) != null) : [...products]
}

/** A short menu fits on the screen, so it gets no search box. */
export const SEARCHABLE_MENU = 6
