import { t } from '@/lib/t'
import useSWR from 'swr'
import { BrandLoader } from '@/components/brand-loader'
import { PhotoStrip } from '@/components/photo-field'
import { Stars } from '@/components/rating'
import { timeAgo } from '@/lib/format'
import { api } from '@/services/api'

/** What clients wrote about a store, service, stay or gigster, newest first. shortcut: shows the latest 20, add "Load more" when listings pass that. */
export function ListingReviews({ kind, id }: { kind: 'merchants' | 'serviceProviders' | 'properties' | 'gigsters'; id: number }) {
  const { data, error } = useSWR([`/${kind}/:id/reviews`, id], () => api[kind].reviews(id))
  return (
    <section aria-labelledby="listing-reviews" className="flex flex-col gap-3">
      <h2 id="listing-reviews" className="text-lg font-extrabold">{t('Customer ratings')}</h2>
      {error && !data ? <p className="text-xs text-muted-foreground">{t('Could not load ratings.')}</p>
        : !data ? <BrandLoader label={t('Loading ratings')} />
        : data.content.length === 0 ? <p className="text-xs text-muted-foreground">{t('No ratings yet.')}</p>
        : (
          <ul className="flex flex-col gap-3">
            {data.content.map((r) => (
              <li key={r.id} className="flex flex-col gap-1 rounded-xl border border-border bg-card p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-bold">{r.reviewer.fullName}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(r.createdAt)}</span>
                </div>
                <Stars value={r.rating} />
                {r.comment ? <p className="text-sm">{r.comment}</p> : null}
                <PhotoStrip photos={r.photos} label={t('Photo')} />
              </li>
            ))}
          </ul>
        )}
    </section>
  )
}
