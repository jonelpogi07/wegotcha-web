import type { CardColor, CardDesign, JobCategory, JobPostDTO, StayBookingDTO } from '@/types'
import { t } from './t.ts'

/** `base` fills the box while the picture loads; `ink` is the title on it. The pictures live in gig-media. */
export type CardColorStyle = { id: CardColor; label: string; base: string; ink: string }

/** Backgrounds for a gig without a photo, in the order the picker shows them. */
export const CARD_COLORS: CardColorStyle[] = [
  { id: 'GREEN', label: t('Green'), base: '#b9ec5b', ink: '#194d0f' },
  { id: 'TEAL', label: t('Teal'), base: '#7be6d9', ink: '#044440' },
  { id: 'BLUE', label: t('Blue'), base: '#99cfff', ink: '#0b2c74' },
  { id: 'PURPLE', label: t('Purple'), base: '#cfb4fd', ink: '#300d65' },
  { id: 'PINK', label: t('Pink'), base: '#ffb3d3', ink: '#640738' },
  { id: 'RED', label: t('Red'), base: '#ffb2a5', ink: '#63090d' },
  { id: 'ORANGE', label: t('Orange'), base: '#ffd078', ink: '#6f2904' },
  { id: 'BLACK', label: t('Black'), base: '#26304c', ink: '#ffffff' },
]

/** Every design is drawn in every color. The first one is used when none was picked. */
export const CARD_DESIGNS: { id: CardDesign; label: string }[] = [
  { id: 'PAPER', label: t('Paper') },
  { id: 'HILLS', label: t('Hills') },
  { id: 'BUBBLES', label: t('Bubbles') },
  { id: 'ICONS', label: t('Icons') },
]

/** What the poster picked by hand; null = not picked. */
export type CardLook = { color: CardColor | null; design: CardDesign | null }
export const NO_LOOK: CardLook = { color: null, design: null }

const CATEGORY_COLOR: Record<JobCategory, CardColor> = {
  ERRANDS_DELIVERY: 'GREEN',
  HOME_REPAIR: 'ORANGE',
  CLEANING: 'TEAL',
  EVENTS: 'RED',
  DIGITAL_ADMIN: 'BLUE',
  BEAUTY_GROOMING: 'PINK',
  APPLIANCE_AIRCON: 'TEAL',
  MOVING_HAULING: 'ORANGE',
  CAREGIVING_PET: 'GREEN',
  TUTORING_LESSONS: 'PURPLE',
  PHOTOGRAPHY_MEDIA: 'BLACK',
  OTHER: 'BLUE',
}

/** The picked color; the category's own when none was picked or this version does not know it. */
export function cardColor(picked: string | null | undefined, category: JobCategory): CardColorStyle {
  const find = (id: string | null | undefined) => CARD_COLORS.find((c) => c.id === id)
  return find(picked) ?? find(CATEGORY_COLOR[category]) ?? CARD_COLORS[2]
}

/** The picked design; paper when none was picked or this version does not know it. */
export function cardDesign(picked: string | null | undefined): CardDesign {
  return CARD_DESIGNS.find((d) => d.id === picked)?.id ?? 'PAPER'
}

/** Only gigs open to everyone have a color; bookings and orders show a plain title. */
export function usesCardColor(job: Pick<JobPostDTO, 'sourceType' | 'visibility' | 'targetGigsterId' | 'targetProviderId'>): boolean {
  return (job.sourceType ?? 'STANDARD') === 'STANDARD' && job.visibility !== 'DIRECT' && !job.targetGigsterId && !job.targetProviderId
}

export type GigCoverContent = { kind: 'photos'; photos: string[] } | { kind: 'color'; color: CardColorStyle; design: CardDesign } | { kind: 'none' }

/** What stands on top of a gig. On a color the title is part of it, so do not show it again. */
export function gigCover(job: JobPostDTO): GigCoverContent {
  const photos = (job.images ?? []).filter(Boolean)
  if (photos.length) return { kind: 'photos', photos }
  return usesCardColor(job) ? { kind: 'color', color: cardColor(job.cardColor, job.category), design: cardDesign(job.cardDesign) } : { kind: 'none' }
}

/** The same for the person's own lists, where a booking shows the service they booked instead of a plain title. */
export function listCover(job: JobPostDTO): GigCoverContent {
  const cover = gigCover(job)
  if (cover.kind !== 'none') return cover
  return job.booked?.photo ? { kind: 'photos', photos: [job.booked.photo] } : { kind: 'color', color: cardColor(null, job.category), design: 'PAPER' }
}

/** What was booked, without the name: that stands beside the photo of the person. */
export function listTitle(job: JobPostDTO): string {
  const booked = job.targetGigsterId || job.targetProviderId ? job.orderItems?.map((i) => i.productName).join(', ') : ''
  return booked || job.title
}

/** A booked stay shows its room, else the property, else the room's name on a color. */
export function stayCover(stay: Pick<StayBookingDTO, 'property' | 'roomType'>): GigCoverContent {
  const photo = stay.roomType.photo || stay.property.thumbnailImage
  return photo ? { kind: 'photos', photos: [photo] } : { kind: 'color', color: CARD_COLORS[1], design: 'PAPER' }
}

/** An order shows what was ordered, else the store, else the names on a color. Clients and riders pass only the store picture: a store is easier to remember than a dish. */
export function orderCover(order: { photo?: string | null; merchantImage?: string | null }): GigCoverContent {
  const photo = order.photo || order.merchantImage
  return photo ? { kind: 'photos', photos: [photo] } : { kind: 'color', color: CARD_COLORS[6], design: 'PAPER' }
}

/** "2× Sisig, Rice +3 more" */
export function orderTitle(items: readonly { productName: string; quantity: number }[] | null | undefined): string {
  const names = (items ?? []).map((i) => (i.quantity > 1 ? `${i.quantity}× ${i.productName}` : i.productName))
  if (!names.length) return t('Order')
  const shown = names.slice(0, 2).join(', ')
  return names.length > 2 ? t('{0} +{1} more', shown, names.length - 2) : shown
}

/** Longer titles get smaller letters. */
export function coverTitleSize(title: string): 26 | 20 | 17 {
  return title.length <= 40 ? 26 : title.length <= 90 ? 20 : 17
}
