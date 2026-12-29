import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CARD_COLORS, CARD_DESIGNS, cardColor, cardDesign, coverTitleSize, gigCover, listCover, listTitle, stayCover, orderCover, orderTitle, usesCardColor } from '../src/lib/card-color.ts'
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

test('the picked design stays; without one, or with one this version does not know, it is paper', () => {
  assert.deepEqual(CARD_DESIGNS.map((d) => d.id), ['PAPER', 'HILLS', 'BUBBLES', 'ICONS'])
  assert.equal(cardDesign('BUBBLES'), 'BUBBLES')
  assert.equal(cardDesign(null), 'PAPER')
  assert.equal(cardDesign('CLOUDS'), 'PAPER')
  const cover = gigCover(gig({ cardColor: 'PINK', cardDesign: 'HILLS' }))
  assert.ok(cover.kind === 'color')
  assert.deepEqual([cover.color.id, cover.design], ['PINK', 'HILLS'])
})

test('post again keeps the design and color', () => {
  assert.equal(postAgainFields(gig({ cardDesign: 'ICONS' })).cardDesign, 'ICONS')
  assert.equal(postAgainFields(gig()).cardDesign, null)
  assert.equal(postAgainFields(gig({ cardColor: 'PINK' })).cardColor, 'PINK')
  assert.equal(postAgainFields(gig()).cardColor, null)
})

test('my own lists show the booked service: its photo, or its name on a color', () => {
  const booking = (over: object = {}) => gig({ title: 'Mika Torres: House cleaning', category: 'CLEANING', targetGigsterId: 4, orderItems: [{ productName: 'House cleaning' }, { productName: 'Ironing' }], ...over })
  assert.deepEqual(listCover(booking({ booked: { photo: 'mop' } })), { kind: 'photos', photos: ['mop'] })
  for (const booked of [undefined, null, { photo: null }]) {
    const cover = listCover(booking({ booked }))
    assert.equal(cover.kind === 'color' && cover.color.id, 'TEAL')
  }
  assert.equal(listTitle(booking()), 'House cleaning, Ironing')
  assert.equal(listTitle(booking({ orderItems: [] })), 'Mika Torres: House cleaning')
  assert.equal(listTitle(gig({ title: 'Deliver lunch', sourceType: 'MERCHANT', orderItems: [{ productName: 'Pancit' }] })), 'Deliver lunch')
  assert.deepEqual(listCover(gig({ images: ['a'] })), { kind: 'photos', photos: ['a'] })
})

test('a booked stay shows its room, else the property, else a color', () => {
  const cover = (photo: string | null | undefined, thumbnailImage: string | null) => stayCover({ roomType: { photo }, property: { thumbnailImage } } as never)
  assert.deepEqual(cover('bed', 'house'), { kind: 'photos', photos: ['bed'] })
  for (const none of [undefined, null, '']) assert.deepEqual(cover(none, 'house'), { kind: 'photos', photos: ['house'] })
  assert.equal(cover(null, null).kind, 'color')
})

test('an order shows what was ordered, else the store, else a color', () => {
  assert.deepEqual(orderCover({ photo: 'sisig', merchantImage: 'store' }), { kind: 'photos', photos: ['sisig'] })
  assert.deepEqual(orderCover({ photo: null, merchantImage: 'store' }), { kind: 'photos', photos: ['store'] })
  assert.equal(orderCover({}).kind, 'color')
  const items = (...names: string[]) => names.map((productName, i) => ({ productName, quantity: i ? 1 : 2 }))
  assert.equal(orderTitle(items('Sisig', 'Rice')), '2× Sisig, Rice')
  assert.equal(orderTitle(items('Sisig', 'Rice', 'Cola', 'Halo-halo')), '2× Sisig, Rice +2 more')
  assert.equal(orderTitle([]), 'Order')
})
