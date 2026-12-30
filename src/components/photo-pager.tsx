import { useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cloudinaryUrl } from '@/lib/cloudinary'
import { formatPeso } from '@/lib/format'
import { t } from '@/lib/t'
import { cn } from '@/lib/utils'

export interface PagerItem {
  /** Null shows the title on a plain page. */
  src: string | null
  title?: string
  rate?: number
}

/** A photo that cannot load leaves the plain gray box behind it; `key` gives the next photo a fresh start. */
export function Photo({ src, alt, width }: { src: string; alt: string; width: number }) {
  return (
    <img
      key={src}
      src={cloudinaryUrl(src, width)}
      alt={alt}
      loading="lazy"
      draggable={false}
      onError={(event) => { event.currentTarget.style.visibility = 'hidden' }}
      className="size-full object-cover"
    />
  )
}

export const PhotoCount = ({ children, top = false }: { children: ReactNode; top?: boolean }) => (
  <span className={cn('pointer-events-none absolute right-3 rounded-full bg-black/65 px-2.5 py-0.5 text-xs font-semibold text-white', top ? 'top-3' : 'bottom-3')}>{children}</span>
)

/** The name and price at the bottom of a photo. The service form uses it too, so what is typed looks like the card. */
export const photoTitleBar = 'absolute inset-x-0 bottom-0 flex items-center gap-3 bg-gradient-to-t from-black/75 via-black/55 to-transparent px-4 pt-12 pb-3 text-left text-base font-bold text-white'

/** Wide photos, one at a time. Items with a title show it, with the price, on the photo. */
export function PhotoPager({ items, label, photoLabel, onOpen, aspect = 'aspect-[16/11]' }: {
  items: PagerItem[]
  label: string
  /** What a screen reader says for photo n. */
  photoLabel: (n: number) => string
  /** Left out when the pager already sits inside a link. */
  onOpen?: (index: number) => void
  aspect?: string
}) {
  const row = useRef<HTMLDivElement>(null)
  const [page, setPage] = useState(0)
  const index = Math.min(page, items.length - 1)
  const many = items.length > 1
  const titled = items.some((item) => item.title)
  const Page = onOpen ? 'button' : 'div'
  const go = (to: number) => row.current?.scrollTo({ left: to * row.current.clientWidth, behavior: 'smooth' })
  const step = (event: MouseEvent, to: number) => {
    // An arrow must not open the card it sits on.
    event.preventDefault()
    event.stopPropagation()
    if (to >= 0 && to < items.length) go(to)
  }
  // aria-disabled, not disabled: a disabled button would lose keyboard focus at the first and last photo.
  const arrow = 'absolute top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white outline-none hover:bg-black/75 focus-visible:ring-3 focus-visible:ring-ring aria-disabled:opacity-40 sm:flex'
  return (
    <section aria-label={label}>
      <div className="relative">
        <div
          ref={row}
          onScroll={(event) => setPage(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth))}
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
        >
          {items.map((item, i) => (
            <Page
              key={i}
              type={onOpen ? 'button' : undefined}
              aria-label={!onOpen ? undefined : item.title ? `${item.title}, ${formatPeso(item.rate ?? 0)}` : photoLabel(i + 1)}
              onClick={onOpen ? () => onOpen(i) : undefined}
              className={cn(aspect, 'relative w-full shrink-0 snap-center overflow-hidden bg-secondary outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset')}
            >
              {item.src ? <Photo src={item.src} alt="" width={1080} /> : null}
              {item.title ? (
                <span className={photoTitleBar}>
                  <span className="min-w-0 flex-1 truncate">{item.title}</span>
                  <span className="shrink-0 font-extrabold">{formatPeso(item.rate ?? 0)}</span>
                </span>
              ) : null}
            </Page>
          ))}
        </div>
        {many ? (
          <>
            <PhotoCount top={titled}>{t('{0} of {1}', index + 1, items.length)}</PhotoCount>
            <button type="button" aria-label={t('Previous photo')} aria-disabled={index === 0} onClick={(event) => step(event, index - 1)} className={cn(arrow, 'left-3')}>
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button type="button" aria-label={t('Next photo')} aria-disabled={index === items.length - 1} onClick={(event) => step(event, index + 1)} className={cn(arrow, 'right-3')}>
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
          </>
        ) : null}
      </div>
      {many && titled ? (
        <div className="flex justify-center gap-1.5 pt-2.5" aria-hidden="true">
          {items.map((_, i) => <span key={i} className={cn('size-1.5 rounded-full', i === index ? 'bg-primary' : 'bg-border')} />)}
        </div>
      ) : null}
    </section>
  )
}
