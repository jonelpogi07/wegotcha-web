import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  filterAndRankSearchResults,
  getSearchMatchScore,
  searchProducts,
  getSearchNotice,
  mergeSearchResults,
} from '../src/lib/catalog-search.ts'

type Item = { id: number; name: string }
const fields = (i: Item) => [i.name]

test('mergeKeepsFirstById', () => {
  const merged = mergeSearchResults<Item>([{ id: 1, name: 'a' }, { id: 2, name: 'b' }], [{ id: 2, name: 'dup' }, { id: 3, name: 'c' }])
  assert.deepEqual(merged.map((i) => `${i.id}:${i.name}`), ['1:a', '2:b', '3:c'])
})

test('exactBeatsFuzzy', () => {
  const items: Item[] = [{ id: 1, name: 'Linis Express' }, { id: 2, name: 'Lines Cleaners' }]
  const exact = getSearchMatchScore('linis', ['Linis Express'])
  const fuzzy = getSearchMatchScore('linis', ['Lines Cleaners'])
  assert.equal(exact?.isFuzzy, false)
  assert.equal(fuzzy?.isFuzzy, true)
  const result = filterAndRankSearchResults(items, 'linis', fields)
  assert.equal(result.mode, 'exact')
  assert.deepEqual(result.items.map((i) => i.id), [1])
})

test('fallsBackToBroaderList', () => {
  const scoped: Item[] = [{ id: 1, name: 'Bakery' }]
  const broader: Item[] = [{ id: 1, name: 'Bakery' }, { id: 2, name: 'Plumbing Pro' }]
  const result = filterAndRankSearchResults(scoped, 'plumbing', fields, broader)
  assert.equal(result.mode, 'closest')
  assert.deepEqual(result.items.map((i) => i.id), [2])
})

test('fallbackModeWhenNothingMatches', () => {
  const broader: Item[] = [{ id: 1, name: 'Bakery' }]
  const result = filterAndRankSearchResults([], 'zzzzzz', fields, broader)
  assert.equal(result.mode, 'fallback')
  assert.deepEqual(result.items, broader)
  assert.equal(filterAndRankSearchResults([], 'zzzzzz', fields).mode, 'none')
  assert.equal(filterAndRankSearchResults([{ id: 1, name: 'x' }], '', fields).mode, 'none')
})

test('noMatchReturnsNull', () => {
  assert.equal(getSearchMatchScore('zzzzzz', ['Bakery']), null)
})

test('noticeCopy', () => {
  assert.equal(getSearchNotice('closest', ' x ', 'stores'), 'Showing closest matches for "x"')
  assert.equal(getSearchNotice('fallback', 'x', 'stores'), 'No exact matches for "x" — showing available stores')
  assert.equal(getSearchNotice('exact', 'x', 'stores'), null)
  assert.equal(getSearchNotice('none', 'x', 'stores'), null)
})

test('underscoreIsPartOfTheName', () => {
  const items: Item[] = [{ id: 1, name: 'Upaya' }, { id: 2, name: 'upaya_shop' }]
  const exact = filterAndRankSearchResults(items, 'Upaya_', fields)
  assert.equal(exact.mode, 'exact')
  assert.deepEqual(exact.items.map((i) => i.id), [2])
  const closest = filterAndRankSearchResults(items.slice(0, 1), 'upaya_', fields)
  assert.equal(closest.mode, 'closest') // the notice says there is no name with "upaya_"
  assert.deepEqual(closest.items.map((i) => i.id), [1])
})

test('aSymbolAloneDoesNotMatchEverything', () => {
  assert.equal(getSearchMatchScore('_', ['Bakery']), null)
  assert.equal(getSearchMatchScore('%', ['Bakery']), null)
  assert.equal(getSearchMatchScore('%', ['Sale 50%'])?.isFuzzy, false)
})

test('capitalLettersAndHyphensNeverMatter', () => {
  assert.equal(getSearchMatchScore('Ana Cleaning', ['Cleaning by Ana'])?.isFuzzy, false)
  assert.equal(getSearchMatchScore('Jo cleaning', ['Cleaning by Jo'])?.isFuzzy, false)
  assert.equal(getSearchMatchScore('pa-ayos', ['Pa ayos ni Juan'])?.isFuzzy, false)
})

test('aRepeatedLetterIsNotCloseToAShortWord', () => {
  assert.equal(getSearchMatchScore('zzzz', ['Stay in a quiet house']), null)
})

test('searchProducts finds by name or description and keeps the menu order', () => {
  const menu = [{ name: 'Pandesal', description: 'Fresh bread' }, { name: 'Ensaymada', description: null }, { name: 'Spanish bread' }]
  assert.deepEqual(searchProducts(menu, 'bread').map((p) => p.name), ['Pandesal', 'Spanish bread'])
  assert.deepEqual(searchProducts(menu, 'pandesl').map((p) => p.name), ['Pandesal'])
  assert.equal(searchProducts(menu, '  ').length, 3)
  assert.equal(searchProducts(menu, 'hammer').length, 0)
})
