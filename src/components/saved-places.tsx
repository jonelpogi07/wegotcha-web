import { t } from '@/lib/t'
import { BedDouble, Store, Wrench } from 'lucide-react'
import { Link } from 'react-router'
import { BrandLoader } from '@/components/brand-loader'
import { RatingInline } from '@/components/rating'
import { Button, buttonVariants } from '@/components/ui/button'
import { useFavorites } from '@/hooks/use-api'
import { cn } from '@/lib/utils'

const KINDS = {
  MERCHANT: { label: t('Store'), path: 'merchants', Icon: Store },
  SERVICE: { label: t('Service'), path: 'services', Icon: Wrench },
  PROPERTY: { label: t('Stay'), path: 'properties', Icon: BedDouble },
} as const

/** Profile > Saved places. */
export function SavedPlaces() {
  const { data, error, mutate } = useFavorites()
  if (!data) {
    if (!error) return <BrandLoader />
    return (
      <>
        <p className="text-sm text-muted-foreground">{t('Could not load your saved places.')}</p>
        <Button variant="outline" className="h-11 w-fit" onClick={() => void mutate()}>{t('Try again')}</Button>
      </>
    )
  }
  if (data.length === 0) {
    return (
      <>
        <p className="text-sm text-muted-foreground">{t('Nothing saved yet. Tap the heart on a store, service or stay to find it here.')}</p>
        <Link to="/explore?tab=merchant" className={cn(buttonVariants({ variant: 'outline' }), 'h-11 w-fit')}>{t('Explore')}</Link>
      </>
    )
  }
  return (
    <ul className="flex flex-col gap-3">
      {data.map((f) => {
        const { label, path, Icon } = KINDS[f.kind]
        return (
          <li key={`${f.kind}-${f.id}`}>
            <Link to={`/${path}/${f.id}`} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
              {f.image ? <img src={f.image} alt="" className="size-14 shrink-0 rounded-xl object-cover" /> : (
                <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-secondary text-muted-foreground"><Icon className="size-6" aria-hidden="true" /></span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{f.name}</span>
                <span className="block truncate text-sm text-muted-foreground">{label} · {f.area}</span>
              </span>
              <RatingInline average={f.ratingAverage ?? 0} count={f.ratingCount ?? 0} className="text-sm" />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
