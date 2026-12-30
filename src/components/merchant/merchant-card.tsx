import { t } from '@/lib/t'
import { Link } from 'react-router'
import { MapPin, Store } from 'lucide-react'
import type { MerchantDTO } from '@/types'
import { MERCHANT_CATEGORY_LABELS } from '@/lib/format'
import { VerifiedBadge } from '@/components/badges'
import { SAVE_ON_PHOTO, SaveButton } from '@/components/listing-actions'
import { RatingInline } from '@/components/rating'
import { useAuth } from '@/lib/auth'
import { distanceLabel, homeOf, pinKm } from '@/lib/geo'
import { cn } from '@/lib/utils'

export function MerchantCard({ merchant }: { merchant: MerchantDTO }) {
  const { user } = useAuth()
  const km = pinKm(homeOf(user), merchant)
  const contents = (
    <>
      <div className="relative aspect-[16/9] overflow-hidden bg-secondary">
        {merchant.bannerImage ? (
          <img src={merchant.bannerImage} alt="" className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <Store className="size-10" aria-hidden="true" />
          </div>
        )}
        <span className="absolute left-3 top-3 max-w-[calc(100%-4.75rem)] rounded-full bg-background/90 px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--accent-ink)]">
          {merchant.categories.map((cat) => (
            <span key={cat} className="inline-block mr-1">{MERCHANT_CATEGORY_LABELS[cat]}</span>
          ))}
        </span>
        <SaveButton kind="MERCHANT" id={merchant.id} name={merchant.name} ownerId={merchant.ownerId} className={SAVE_ON_PHOTO} />
      </div>
      <div className="flex flex-col gap-2 p-4">
        <div className="flex min-w-0 items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="flex min-w-0 items-center gap-1.5 text-base font-extrabold">
              <span className="truncate">{merchant.name}</span>
              {merchant.isVerified ? <VerifiedBadge kind="partner" compact /> : null}
            </h3>
            <p className="truncate text-sm text-muted-foreground">{merchant.tagline || t('Local neighborhood store')}</p>
          </div>
          <RatingInline average={merchant.ratingAverage} count={merchant.ratingCount} />
        </div>
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="flex min-w-0 items-center gap-1 truncate">
            <MapPin className="size-3 shrink-0" aria-hidden="true" />
            {merchant.barangay}, {merchant.city.split(',')[0]}
          </span>
          <span className="shrink-0">{t('{0}–{1} min', merchant.prepTimeMin, merchant.prepTimeMax)}</span>
        </div>
        {km != null ? <span className="text-[11px] font-semibold">{distanceLabel(km)}</span> : null}
        <div className="flex items-center justify-between text-xs">
          <span className={cn('font-bold', merchant.acceptingOrders ? 'text-success-ink' : 'text-muted-foreground')}>
            {merchant.acceptingOrders ? t('OPEN') : merchant.canReceivePayment === false ? t('NOT TAKING ORDERS YET') : t('CLOSED')}
          </span>
          <span className={cn('font-semibold', merchant.lat == null && 'text-warning-ink')}>
            {merchant.lat == null ? t('Store location not set') : merchant.open24Hours ? t('Open 24 hours') : `${merchant.openTime}–${merchant.closeTime}`}
          </span>
        </div>
      </div>
    </>
  )

  const className = cn(
    'block overflow-hidden rounded-2xl border border-border bg-card transition-opacity',
    !merchant.acceptingOrders && 'cursor-not-allowed opacity-55',
  )

  return merchant.acceptingOrders ? (
    <Link to={`/merchants/${merchant.id}`} className={className}>{contents}</Link>
  ) : (
    <article className={className}>{contents}</article>
  )
}
