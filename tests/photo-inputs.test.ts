import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const page = (name: string) => readFileSync(new URL(`../src/pages/${name}.tsx`, import.meta.url), 'utf8')

// The post form can still be open while the edit page loads, so the two never share an id.
test('each gig form opens its own photo input', () => {
  const ids = ['post-job-page', 'edit-job-page'].map((name) => {
    const source = page(name)
    const id = /<input\s+id="([^"]+)"\s+type="file"/.exec(source)?.[1]
    assert.ok(id && source.includes(`getElementById('${id}')`), name)
    return id
  })
  assert.notEqual(ids[0], ids[1])
})
