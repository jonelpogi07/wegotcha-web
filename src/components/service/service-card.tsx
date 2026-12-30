import { t } from '@/lib/t'
import { Link } from 'react-router'
import { MapPin, Wrench } from 'lucide-react'
import type { ServiceProviderDTO } from '@/types'
import { aboutKm } from '@/lib/geo'
import { SERVICE_CATEGORY_LABELS, formatPeso } from '@/lib/format'
import { SAVE_ON_PHOTO, SaveButton } from '@/components/listing-actions'
import { Photo } from '@/components/photo-pager'
import { RatingInline } from '@/components/rating'
import { VerifiedBadge } from '@/components/badges'
import { cn } from '@/lib/utils'

export function ServiceCard({ provider }: { provider: ServiceProviderDTO }) {
  const contents = (
    <>
      <div className="relative aspect-[16/11] w-full bg-secondary">
        {provider.thumbnailImage ? (
          <Photo src={provider.thumbnailImage} alt="" width={1080} />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground"><Wrench className="size-10" aria-hidden="true" /></div>
        )}
        <SaveButton kind="SERVICE" id={provider.id} name={provider.name} ownerId={provider.ownerId} className={SAVE_ON_PHOTO} />
      </div>
      <div className="flex flex-col gap-1 px-4 pt-3 pb-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-1.5">
            <h3 className="truncate font-extrabold">{provider.name}</h3>
            {provider.isVerified ? <VerifiedBadge kind="partner" compact /> : null}
          </span>
          <span className="shrink-0 font-extrabold">{t('From {0}', formatPeso(provider.startingRate))}</span>
        </div>
        <p className="line-clamp-2 text-sm">{provider.bio || t('Local home service professional')}</p>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <RatingInline average={provider.ratingAverage} count={provider.ratingCount} />
          <span>{SERVICE_CATEGORY_LABELS[provider.category]}</span>
          {provider.responseTimeEstimate ? <span>{provider.responseTimeEstimate}</span> : null}
          <span className="flex items-center gap-1">
            <MapPin className="size-3 shrink-0" aria-hidden="true" />
            {provider.barangay}
          </span>
          {provider.distanceKm != null ? <span className="font-semibold">{aboutKm(provider.distanceKm)}</span> : null}
        </div>
        {provider.isAvailable ? null : <p className="text-xs font-bold text-muted-foreground">{t('UNAVAILABLE')}</p>}
      </div>
    </>
  )

  const className = cn(
    'block overflow-hidden rounded-2xl border border-border bg-card transition-opacity',
    !provider.isAvailable && 'cursor-not-allowed opacity-55',
  )

  return provider.isAvailable ? (
    <Link to={`/services/${provider.id}`} className={className}>{contents}</Link>
  ) : (
    <article className={className}>{contents}</article>
  )
}
