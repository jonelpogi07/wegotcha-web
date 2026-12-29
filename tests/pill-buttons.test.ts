import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'

const read = (file: string) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8')
const css = read('index.css').replace(/\r/g, '')

type Rgb = [number, number, number]
function rgb(color: string, under: Rgb = [255, 255, 255]): Rgb {
  if (color.startsWith('#')) return [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) as Rgb
  const [r, g, b, alpha] = color.match(/[\d.]+/g)!.map(Number)
  return [r, g, b].map((c, i) => c * alpha + under[i] * (1 - alpha)) as Rgb
}
const luminance = (color: Rgb) => {
  const [r, g, b] = color.map((c) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: Rgb, b: Rgb) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05)

/** The value a page gets: the colour theme's own, else the base of that mode. */
function token(name: string, accent: string, dark: boolean): string {
  for (const selector of [`${dark ? '.dark' : ''}[data-accent='${accent}'] {`, dark ? '.dark {' : ':root {']) {
    const start = css.indexOf(`\n${selector}`)
    assert.ok(start >= 0, selector)
    const value = css.slice(start, css.indexOf('\n}', start)).match(new RegExp(`--${name}: ([^;]+);`))?.[1]
    if (value) return value
  }
  throw new Error(`${name} ${accent}`)
}

test('pill buttons are easy to read in every colour theme, light and dark', () => {
  for (const accent of ['orange', 'coral', 'mint', 'sky', 'lavender', 'lemon']) {
    for (const dark of [false, true]) {
      const card = rgb(token('card', accent, dark))
      const ink = rgb(token('accent-ink', accent, dark))
      const text = token('accent-foreground', accent, dark)
      assert.ok(contrast(rgb(text), rgb(token('accent-primary', accent, dark))) >= 4.5, `${accent} dark=${dark}: main pill`)
      assert.ok(!['#ffffff', '#0f172a'].includes(text), `${accent} dark=${dark}: text is a dark shade of the accent`)
      assert.ok(contrast(ink, rgb(token('accent-soft', accent, dark), card)) >= 4.5, `${accent} dark=${dark}: soft pill`)
    }
  }
})

test('Book, Invite and Apply share the pill styles, and Book is last (right side)', () => {
  const card = read('components/gigster/gigster-card.tsx')
  assert.match(card, /pillSoft/)
  assert.ok(card.indexOf("t('Invite')") > 0 && card.indexOf("t('Invite')") < card.indexOf("{t('Book')}"))
  assert.match(card, /variant="pill"/)
  assert.match(read('components/job-card.tsx'), /variant="pill"/)
})

test('every Book button, up to the last step, is a pill', () => {
  const files = { 'components/gigster/gigster-detail-sheet.tsx': 3, 'components/gigster/book-gigster-modal.tsx': 2, 'components/service/book-service-modal.tsx': 2, 'components/property/book-stay-sheet.tsx': 2, 'pages/service-detail-page.tsx': 1, 'pages/property-detail-page.tsx': 1 }
  for (const [file, count] of Object.entries(files)) assert.equal(read(file).match(/variant(=|: )["']pill(Soft)?["']/g)?.length, count, file)
})

test('the main button has the accent colour from Settings and round ends everywhere', () => {
  const button = read('components/ui/button.tsx')
  assert.match(button, /default: "bg-\[var\(--accent-primary\)\] text-primary-foreground /)
  assert.match(button, /"group\/button [^"]*\brounded-full\b/)
  for (const file of ['components/confirm-dialog.tsx', 'components/rating-modal.tsx', 'components/explore/mine/posted-gigs.tsx', 'components/explore/mine/applicant-row.tsx']) assert.doesNotMatch(read(file), /bg-success(?!-)/, file)
  assert.doesNotMatch(read('components/ui/sonner.tsx'), /actionButton: "[^"]*bg-primary/)
  for (const file of ['components/layout/app-shell.tsx', 'components/merchant/product-picker.tsx']) assert.doesNotMatch(read(file), /items-center justify-center rounded-full bg-primary text-primary-foreground(?! px| text)|bg-\[var\(--accent-ink\)\]/, file)
})
