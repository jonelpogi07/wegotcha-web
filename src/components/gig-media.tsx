import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import black from '@/assets/gig-colors/gig-black.webp'
import blue from '@/assets/gig-colors/gig-blue.webp'
import green from '@/assets/gig-colors/gig-green.webp'
import orange from '@/assets/gig-colors/gig-orange.webp'
import pink from '@/assets/gig-colors/gig-pink.webp'
import purple from '@/assets/gig-colors/gig-purple.webp'
import red from '@/assets/gig-colors/gig-red.webp'
import teal from '@/assets/gig-colors/gig-teal.webp'
import { coverTitleSize, gigCover, type CardColorStyle } from '@/lib/card-color'
import { cloudinaryUrl } from '@/lib/cloudinary'
import { t } from '@/lib/t'
import { cn } from '@/lib/utils'
import type { CardColor, JobPostDTO } from '@/types'

const PICTURES: Record<CardColor, string> = { GREEN: green, TEAL: teal, BLUE: blue, PURPLE: purple, PINK: pink, RED: red, ORANGE: orange, BLACK: black }

export function colorBackground(color: CardColorStyle): CSSProperties {
  return { backgroundColor: color.base, backgroundImage: `url("${PICTURES[color.id]}")`, backgroundSize: 'cover', backgroundPosition: 'center' }
}

/** The title on the poster's color, for a gig without a photo. */
export function ColorCover({ title, color, short = false, heading: Heading = 'p', className }: {
  title: string
  color: CardColorStyle
  /** Stops after 4 lines, for lists. */
  short?: boolean
  heading?: 'h1' | 'h3' | 'p'
  className?: string
}) {
  return (
    <div className={cn('flex aspect-[16/10] min-h-fit w-full items-center justify-center px-7 py-6', className)} style={colorBackground(color)}>
      <Heading
        className={cn('text-center leading-tight font-extrabold text-balance [overflow-wrap:anywhere]', short && 'line-clamp-4')}
        style={{ color: color.ink, fontSize: coverTitleSize(title) }}
      >
        {title}
      </Heading>
    </div>
  )
}

/** A photo that cannot load leaves the plain gray box behind it. */
function Photo({ src, alt, width }: { src: string; alt: string; width: number }) {
  return (
    <img
      src={cloudinaryUrl(src, width)}
      alt={alt}
      loading="lazy"
      draggable={false}
      onError={(event) => { event.currentTarget.style.visibility = 'hidden' }}
      className="size-full object-cover"
    />
  )
}

const Count = ({ children }: { children: ReactNode }) => (
  <span className="pointer-events-none absolute right-3 bottom-3 rounded-full bg-black/65 px-2.5 py-0.5 text-xs font-semibold text-white">{children}</span>
)

/** Top of a gig card: the first photo, or the title on a color. */
export function GigCover({ job }: { job: JobPostDTO }) {
  const cover = gigCover(job)
  if (cover.kind === 'none') return null
  if (cover.kind === 'color') return <ColorCover title={job.title} color={cover.color} heading="h3" short />
  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden bg-secondary">
      <Photo src={cover.photos[0]} alt="" width={800} />
      {cover.photos.length > 1 ? <Count>+{cover.photos.length - 1}</Count> : null}
    </div>
  )
}

/** Top of the gig page: every photo, one at a time, or the whole title on a color. */
export function GigGallery({ job, onOpen }: { job: JobPostDTO; onOpen: (index: number) => void }) {
  const row = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const cover = gigCover(job)
  if (cover.kind === 'none') return null
  if (cover.kind === 'color') return <ColorCover title={job.title} color={cover.color} heading="h1" />

  const { photos } = cover
  const go = (to: number) => row.current?.scrollTo({ left: to * row.current.clientWidth, behavior: 'smooth' })
  const arrow = 'absolute top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white outline-none hover:bg-black/75 focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-0 sm:flex'
  return (
    <section aria-label={t('Gig photos')} className="relative">
      <div
        ref={row}
        onScroll={(event) => setIndex(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth))}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto"
      >
        {photos.map((src, i) => (
          <button
            key={i}
            type="button"
            aria-label={t('Gig photo {0}', i + 1)}
            onClick={() => onOpen(i)}
            className="aspect-[4/3] w-full shrink-0 snap-center overflow-hidden bg-secondary outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
          >
            <Photo src={src} alt="" width={1080} />
          </button>
        ))}
      </div>
      {photos.length > 1 ? (
        <>
          <Count>{t('{0} of {1}', index + 1, photos.length)}</Count>
          <button type="button" aria-label={t('Previous photo')} disabled={index === 0} onClick={() => go(index - 1)} className={cn(arrow, 'left-3')}>
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <button type="button" aria-label={t('Next photo')} disabled={index === photos.length - 1} onClick={() => go(index + 1)} className={cn(arrow, 'right-3')}>
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </>
      ) : null}
    </section>
  )
}
