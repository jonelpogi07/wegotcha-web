import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CARD_COLORS, cardColor, coverTitleSize, gigCover, usesCardColor } from '../src/lib/card-color.ts'
import { postAgainFields } from '../src/lib/post-again.ts'

const gig = (over: object = {}) => ({ title: 'Math tutor', description: 'x', category: 'TUTORING_LESSONS', amount: 350, images: [], ...over }) as never

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

test('the title is readable on every color', () => {
  assert.equal(CARD_COLORS.length, 8)
  for (const { id, base, ink } of CARD_COLORS) {
    const [dark, bright] = [light(base), light(ink)].sort((a, b) => a - b)
    assert.ok((bright + 0.05) / (dark + 0.05) >= 4.5, id)
  }
})

test('a photo wins over a color, and empty photos do not count', () => {
  assert.deepEqual(gigCover(gig({ images: ['a', '', 'b'], cardColor: 'PINK' })), { kind: 'photos', photos: ['a', 'b'] })
  assert.equal(gigCover(gig({ images: [''] })).kind, 'color')
  assert.equal(gigCover(gig({ images: null })).kind, 'color')
})

test('the picked color stays; without one the category decides', () => {
  assert.equal(cardColor('PINK', 'CLEANING').id, 'PINK')
  assert.equal(cardColor(null, 'CLEANING').id, 'TEAL')
  assert.equal(cardColor(null, 'TUTORING_LESSONS').id, 'PURPLE')
  assert.equal(cardColor('GOLD', 'EVENTS').id, 'RED') // a color only a newer version knows
  assert.equal(cardColor(null, 'NEW_CATEGORY' as never).id, 'BLUE')
})

test('bookings and orders have no color', () => {
  assert.equal(usesCardColor(gig({ sourceType: 'STANDARD' })), true)
  for (const over of [{ visibility: 'DIRECT' }, { sourceType: 'SERVICE' }, { sourceType: 'MERCHANT' }, { targetGigsterId: 3 }, { targetProviderId: 3 }]) {
    assert.equal(gigCover(gig(over)).kind, 'none', JSON.stringify(over))
  }
})

test('longer titles get smaller letters', () => {
  assert.deepEqual([40, 41, 90, 91].map((n) => coverTitleSize('a'.repeat(n))), [26, 20, 20, 17])
})

test('post again keeps the color', () => {
  assert.equal(postAgainFields(gig({ cardColor: 'PINK' })).cardColor, 'PINK')
  assert.equal(postAgainFields(gig()).cardColor, null)
})
