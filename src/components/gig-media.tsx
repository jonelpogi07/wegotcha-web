import type { CSSProperties } from 'react'
import { Photo, PhotoCount, PhotoPager } from '@/components/photo-pager'
import { coverTitleSize, gigCover, type CardColorStyle, type GigCoverContent } from '@/lib/card-color'
import { t } from '@/lib/t'
import { cn } from '@/lib/utils'
import type { CardDesign, JobPostDTO } from '@/types'

// One picture per design and color, named paper-green.webp and so on.
const PICTURES = import.meta.glob<string>('../assets/gig-looks/*.webp', { eager: true, query: '?url', import: 'default' })

export function lookBackground(color: CardColorStyle, design: CardDesign): CSSProperties {
  const picture = PICTURES[`../assets/gig-looks/${design.toLowerCase()}-${color.id.toLowerCase()}.webp`]
  return { backgroundColor: color.base, backgroundImage: `url("${picture}")`, backgroundSize: 'cover', backgroundPosition: 'center' }
}

/** The title on the poster's color, for a gig without a photo. */
export function ColorCover({ title, color, design, short = false, heading: Heading = 'p', className }: {
  title: string
  color: CardColorStyle
  design: CardDesign
  /** Stops after 4 lines, for lists. */
  short?: boolean
  heading?: 'h1' | 'h3' | 'p'
  className?: string
}) {
  return (
    <div className={cn('flex aspect-[16/10] min-h-fit w-full items-center justify-center px-7 py-6', className)} style={lookBackground(color, design)}>
      <Heading
        className={cn('text-center leading-tight font-extrabold text-balance [overflow-wrap:anywhere]', short && 'line-clamp-4')}
        style={{ color: color.ink, fontSize: coverTitleSize(title) }}
      >
        {title}
      </Heading>
    </div>
  )
}

/** Top of a gig card: the first photo, or the title on a color. */
export function GigCover({ job }: { job: JobPostDTO }) {
  return <Cover cover={gigCover(job)} title={job.title} />
}

/** low: half as high as wide, for the person's own lists. */
export function Cover({ cover, title, low = false }: { cover: GigCoverContent; title: string; low?: boolean }) {
  if (cover.kind === 'none') return null
  if (cover.kind === 'color') return <ColorCover title={title} color={cover.color} design={cover.design} heading="h3" short className={low ? 'aspect-[2/1]' : undefined} />
  return (
    <div className={cn('relative w-full overflow-hidden bg-secondary', low ? 'aspect-[2/1]' : 'aspect-[16/10]')}>
      <Photo src={cover.photos[0]} alt="" width={800} />
      {cover.photos.length > 1 ? <PhotoCount>+{cover.photos.length - 1}</PhotoCount> : null}
    </div>
  )
}

/** Top of the gig page: every photo, one at a time, or the whole title on a color. */
export function GigGallery({ job, onOpen }: { job: JobPostDTO; onOpen: (index: number) => void }) {
  const cover = gigCover(job)
  if (cover.kind === 'none') return null
  if (cover.kind === 'color') return <ColorCover title={job.title} color={cover.color} design={cover.design} heading="h1" />

  return <PhotoPager items={cover.photos.map((src) => ({ src }))} label={t('Gig photos')} photoLabel={(n) => t('Gig photo {0}', n)} onOpen={onOpen} aspect="aspect-[4/3]" />
}
