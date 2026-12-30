import { t } from '@/lib/t'
import { useState } from 'react'
import { BedDouble, Bookmark, Briefcase, Store, Users, Wrench } from 'lucide-react'
import { Link } from 'react-router'
import { BrandLoader } from '@/components/brand-loader'
import { SaveButton } from '@/components/listing-actions'
import { ToggleChip } from '@/components/location/nearest-chip'
import { RatingInline } from '@/components/rating'
import { Button, buttonVariants } from '@/components/ui/button'
import { useFavorites } from '@/hooks/use-api'
import { formatPeso } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { SavedKind } from '@/types'

const KINDS = {
  GIG: { label: t('Gig'), plural: t('Gigs'), path: 'jobs', Icon: Briefcase },
  GIGSTER: { label: t('Gigster'), plural: t('Gigsters'), path: 'gigsters', Icon: Users },
  MERCHANT: { label: t('Store'), plural: t('Stores'), path: 'merchants', Icon: Store },
  SERVICE: { label: t('Service'), plural: t('Services'), path: 'services', Icon: Wrench },
  PROPERTY: { label: t('Stay'), plural: t('Stays'), path: 'properties', Icon: BedDouble },
} as const

/** Profile > Saved. */
export function SavedList() {
  const { data, error, mutate } = useFavorites()
  const [kind, setKind] = useState<SavedKind | null>(null)
  if (!data) {
    if (!error) return <BrandLoader />
    return (
      <>
        <p className="text-sm text-muted-foreground">{t('Could not load what you saved.')}</p>
        <Button variant="outline" className="h-11 w-fit" onClick={() => void mutate()}>{t('Try again')}</Button>
      </>
    )
  }
  if (data.length === 0) {
    return (
      <>
        <p className="text-sm text-muted-foreground">{t('Nothing saved yet. Tap the bookmark on a gig, gigster, store, service or stay to find it here.')}</p>
        <Link to="/explore?tab=gigs" className={cn(buttonVariants({ variant: 'outline' }), 'h-11 w-fit')}>{t('Gigs')}</Link>
      </>
    )
  }
  const shown = data.filter((f) => kind === null || f.kind === kind)
  return (
    <>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1" role="group" aria-label={t('Categories')}>
        <ToggleChip on={kind === null} icon={Bookmark} label={t('All')} onClick={() => setKind(null)} />
        {(Object.keys(KINDS) as SavedKind[]).map((id) => <ToggleChip key={id} on={kind === id} icon={KINDS[id].Icon} label={KINDS[id].plural} onClick={() => setKind(id)} />)}
      </div>
      {shown.length === 0 ? <p className="text-sm text-muted-foreground">{t('Nothing saved here')}</p> : null}
      <ul className="flex flex-col gap-3">
        {shown.map((f) => {
          const { label, path, Icon } = KINDS[f.kind]
          const detail = f.amount != null ? formatPeso(f.amount) : f.area
          return (
            <li key={`${f.kind}-${f.id}`} className="flex items-center rounded-2xl border border-border bg-card pr-1">
              <Link to={`/${path}/${f.id}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-3">
                {f.image ? <img src={f.image} alt="" className="size-14 shrink-0 rounded-xl object-cover" /> : (
                  <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-secondary text-muted-foreground"><Icon className="size-6" aria-hidden="true" /></span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{f.name}</span>
                  <span className="line-clamp-2 text-sm text-muted-foreground">{detail ? `${label} · ${detail}` : label}</span>
                  {f.open ? null : <span className="block text-sm font-semibold text-warning-ink">{t('No longer open')}</span>}
                </span>
                {f.kind === 'GIG' ? null : <RatingInline average={f.ratingAverage ?? 0} count={f.ratingCount ?? 0} className="text-sm" />}
              </Link>
              <SaveButton kind={f.kind} id={f.id} name={f.name} />
            </li>
          )
        })}
      </ul>
    </>
  )
}
