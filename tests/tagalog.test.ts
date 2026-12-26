import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import { setWords, t } from '../src/lib/t.ts'
import { tl } from '../src/lib/tl.ts'

const scope = globalThis as { __wegotchaLang?: string }
const files = ['src', 'app'].filter((d) => existsSync(d)).flatMap((d) => readdirSync(d, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f)).map((f) => join(d, f)))
const slots = (s: string) => [...new Set(s.match(/\{\d+\}/g) ?? [])]

function usedTexts() {
  const used = new Map<string, string>()
  for (const file of files) {
    const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
    const visit = (n: ts.Node) => {
      if (ts.isCallExpression(n) && n.expression.getText(source) === 't' && n.arguments[0] && ts.isStringLiteralLike(n.arguments[0])) used.set(n.arguments[0].text, file)
      n.forEachChild(visit)
    }
    visit(source)
  }
  return used
}

test('every screen text has a Tagalog text, and it fills only the values the English one has', () => {
  const used = usedTexts()
  assert.ok(used.size > 1000)
  assert.deepEqual([...used].filter(([text]) => !tl[text]).map(([text, file]) => `${file}: ${text}`), [])
  assert.deepEqual(Object.keys(tl).filter((text) => slots(tl[text]).some((slot) => !slots(text).includes(slot))), [])
  assert.deepEqual(Object.keys(tl).filter((text) => !used.has(text)), [])
})

test('English is the default, Tagalog shows when chosen, and empty values leave no "undefined"', () => {
  assert.equal(t('Reject {0}\'s pitch?', 'Ana'), "Reject Ana's pitch?")
  assert.equal(t('Filters{0}', undefined), 'Filters')
  setWords(tl)
  scope.__wegotchaLang = 'tl'
  try {
    assert.equal(t('Reject {0}\'s pitch?', 'Ana'), 'Tanggihan ang pitch ni Ana?')
    assert.equal(t('A text with no Tagalog'), 'A text with no Tagalog')
  } finally {
    scope.__wegotchaLang = undefined
  }
})
