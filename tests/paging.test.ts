import { test } from 'node:test'
import assert from 'node:assert/strict'
import { allPages } from '../src/lib/paging.ts'

const rows = (n: number) => Array.from({ length: n }, (_, i) => ({ id: i + 1 }))
const server = (all: { id: number }[], calls: number[] = []) => async (page: number, size: number) => {
  calls.push(page)
  return { content: all.slice(page * size, (page + 1) * size), size }
}

test('loads every page, so the oldest rows are reachable', async () => {
  const calls: number[] = []
  const result = await allPages(server(rows(120), calls))
  assert.equal(result.content.length, 120)
  assert.equal(result.content.at(-1)?.id, 120)
  assert.deepEqual(calls, [0, 1, 2])
})

test('a short first page costs one request', async () => {
  const calls: number[] = []
  assert.equal((await allPages(server(rows(3), calls))).content.length, 3)
  assert.deepEqual(calls, [0])
})

test('a row pushed onto the next page while loading is not listed twice', async () => {
  const pages = [rows(50), [{ id: 50 }, { id: 51 }]]
  const result = await allPages(async (page) => ({ content: pages[page] }))
  assert.equal(result.content.length, 51)
})

test('a failed page fails the load instead of showing a partial list', async () => {
  await assert.rejects(allPages(async (page) => {
    if (page === 1) throw new Error('offline')
    return { content: rows(50) }
  }), /offline/)
})
