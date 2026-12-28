import type { CardColor, JobCategory, JobPostDTO } from '@/types'
import { t } from './t.ts'

/** `base` fills the box while the picture loads; `ink` is the title on it. The pictures live in gig-media. */
export type CardColorStyle = { id: CardColor; label: string; base: string; ink: string }

/** Backgrounds for a gig without a photo, in the order the picker shows them. */
export const CARD_COLORS: CardColorStyle[] = [
  { id: 'GREEN', label: t('Green'), base: '#d4f76e', ink: '#1d5511' },
  { id: 'TEAL', label: t('Teal'), base: '#9ff4e6', ink: '#064a46' },
  { id: 'BLUE', label: t('Blue'), base: '#b6dfff', ink: '#0b2c74' },
  { id: 'PURPLE', label: t('Purple'), base: '#decafe', ink: '#3b1179' },
  { id: 'PINK', label: t('Pink'), base: '#ffc9e0', ink: '#730a41' },
  { id: 'RED', label: t('Red'), base: '#ffc5ba', ink: '#720c10' },
  { id: 'ORANGE', label: t('Orange'), base: '#ffe195', ink: '#6f2904' },
  { id: 'BLACK', label: t('Black'), base: '#344061', ink: '#ffffff' },
]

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

/** Only gigs open to everyone have a color; bookings and orders show a plain title. */
export function usesCardColor(job: Pick<JobPostDTO, 'sourceType' | 'visibility' | 'targetGigsterId' | 'targetProviderId'>): boolean {
  return (job.sourceType ?? 'STANDARD') === 'STANDARD' && job.visibility !== 'DIRECT' && !job.targetGigsterId && !job.targetProviderId
}

export type GigCoverContent = { kind: 'photos'; photos: string[] } | { kind: 'color'; color: CardColorStyle } | { kind: 'none' }

/** What stands on top of a gig. On a color the title is part of it, so do not show it again. */
export function gigCover(job: JobPostDTO): GigCoverContent {
  const photos = (job.images ?? []).filter(Boolean)
  if (photos.length) return { kind: 'photos', photos }
  return usesCardColor(job) ? { kind: 'color', color: cardColor(job.cardColor, job.category) } : { kind: 'none' }
}

/** Longer titles get smaller letters. */
export function coverTitleSize(title: string): 26 | 20 | 17 {
  return title.length <= 40 ? 26 : title.length <= 90 ? 20 : 17
}
