import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const page = (name: string) => readFileSync(new URL(`../src/pages/${name}.tsx`, import.meta.url), 'utf8')

// "Post Gig" can open on top of the edit page, so both forms can be on screen at once.
test('each gig form opens its own photo input', () => {
  const ids = ['post-job-page', 'edit-job-page'].map((name) => {
    const source = page(name)
    const id = /<input\s+id="([^"]+)"\s+type="file"/.exec(source)?.[1]
    assert.ok(id && source.includes(`getElementById('${id}')`), name)
    return id
  })
  assert.notEqual(ids[0], ids[1])
})
