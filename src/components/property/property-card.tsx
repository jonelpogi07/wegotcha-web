import { useAuth } from '@/lib/auth'
import { distanceLabel, homeOf, pinKm } from '@/lib/geo'
import { t } from '@/lib/t'
import { Link } from 'react-router'
import { BedDouble, MapPin } from 'lucide-react'
import type { PropertyDTO } from '@/types'
import { PROPERTY_TYPE_LABELS, formatPeso } from '@/lib/format'
import { SAVE_ON_PHOTO, SaveButton } from '@/components/listing-actions'
import { RatingInline } from '@/components/rating'
import { VerifiedBadge } from '@/components/badges'

/** Guest-facing listing card. Dates are carried to the detail page so availability shows at once. */
export function PropertyCard({ property, dates }: { property: PropertyDTO; dates?: { checkIn?: string; checkOut?: string } }) {
  const { user } = useAuth()
  const km = pinKm(homeOf(user), property)
  const query = new URLSearchParams()
  if (dates?.checkIn && dates?.checkOut) {
    query.set('checkIn', dates.checkIn)
    query.set('checkOut', dates.checkOut)
  }
  const search = query.toString()
  const to = `/properties/${property.id}${search ? `?${search}` : ''}`
  return (
    <Link
      to={to}
      className="group block overflow-hidden rounded-2xl border border-border/80 bg-card shadow-card transition-colors outline-none hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="relative aspect-[16/10] bg-secondary">
        {property.thumbnailImage ? (
          <img src={property.thumbnailImage} alt="" loading="lazy" className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <BedDouble className="size-10" aria-hidden="true" />
          </div>
        )}
        <span className="absolute top-3 left-3 rounded-full bg-card/95 px-2.5 py-1 text-[11px] font-bold text-foreground shadow-card">
          {PROPERTY_TYPE_LABELS[property.type]}
        </span>
        <SaveButton kind="PROPERTY" id={property.id} name={property.name} ownerId={property.ownerId} className={SAVE_ON_PHOTO} />
      </div>
      <div className="flex flex-col gap-1.5 p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="flex min-w-0 items-center gap-1.5 text-base leading-snug font-extrabold">
            <span className="truncate">{property.name}</span>
            {property.isVerified ? <VerifiedBadge kind="partner" compact /> : null}
          </h3>
          <div className="shrink-0 text-[11px]">
            <RatingInline average={property.ratingAverage} count={property.ratingCount} />
          </div>
        </div>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{[property.barangay, property.city].filter(Boolean).join(', ')}</span>
        </p>
        {km != null ? <p className="text-[11px] font-semibold text-muted-foreground">{distanceLabel(km)}</p> : null}
        <p className="mt-1.5 text-sm">
          {property.fromPrice != null ? (
            <>
              <span className="text-xs text-muted-foreground">{t('From')}{' '}</span>
              <span className="text-lg font-extrabold tabular-nums text-success-ink">{formatPeso(property.fromPrice)}</span>
              <span className="text-xs text-muted-foreground">{' '}{t('/ night')}</span>
            </>
          ) : (
            <span className="text-xs font-medium text-muted-foreground">{t('No rooms yet')}</span>
          )}
        </p>
      </div>
    </Link>
  )
}
