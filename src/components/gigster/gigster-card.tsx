import { t } from '@/lib/t'
import { UserPlus } from 'lucide-react'
import { Link } from 'react-router'
import { loginHref } from '@/components/require-auth'
import { aboutKm } from '@/lib/geo'
import type { JobCategory, NearbyGigsterDTO } from '@/types'
import { CATEGORY_LABELS, formatPeso, livesIn, RATE_TYPE_VIEW_LABELS, WEEKDAYS } from '@/lib/format'
import { plural } from '@/lib/plural'
import { RatingInline } from '@/components/rating'
import { UserBadge } from '@/components/badges'
import { Button, buttonVariants } from '@/components/ui/button'
import { SaveButton } from '@/components/listing-actions'
import { PhotoPager } from '@/components/photo-pager'
import { UserAvatar } from '@/components/user-avatar'
import { serviceCovers } from '@/lib/service-covers'
import { cn } from '@/lib/utils'

export function GigsterCard({
  gigster,
  onOpen,
  onInvite,
  preview = false,
}: {
  gigster: NearbyGigsterDTO
  /** With a service id, the profile opens at that service. */
  onOpen: (serviceId?: number) => void
  /** Omitted when signed out: the invite action then links to login. */
  onInvite?: () => void
  /** My own card: looks the same, but nobody can be booked or invited from it. */
  preview?: boolean
}) {
  const services = (gigster.services ?? []).filter((service) => service.isActive)
  const covers = serviceCovers(gigster.services)
  const meta = [
    gigster.rateType ? RATE_TYPE_VIEW_LABELS[gigster.rateType] : null,
    gigster.isNegotiable ? t('Negotiable') : null,
    gigster.availableDays?.length
      ? gigster.availableDays.length >= WEEKDAYS.length ? t('Anytime') : gigster.availableDays.join(', ')
      : null,
    gigster.barangay ? livesIn(gigster) : null,
  ].filter(Boolean).join(' · ')
  const chips = services.length
    ? services.map((service) => `${service.name} · ${formatPeso(service.rate)}`)
    : gigster.skills.map((skill) => CATEGORY_LABELS[skill as JobCategory] ?? skill)

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex items-center">
      <button type="button" onClick={() => onOpen()} className="flex min-w-0 flex-1 items-center gap-2.5 px-4 py-3 text-left">
        <UserAvatar user={gigster} className="size-12 text-sm" />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-base font-bold">{gigster.fullName}</span>
            <UserBadge user={gigster} />
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-muted-foreground">
            <RatingInline average={gigster.ratingAverage} count={gigster.ratingCount} />
            <span>{t('{0} completed', plural(gigster.completedGigs, 'gig', 'gigs'))}</span>
            {gigster.distanceKm != null ? <span className="font-semibold text-foreground">{aboutKm(gigster.distanceKm)}</span> : null}
          </span>
        </span>
      </button>
      {preview ? null : <SaveButton kind="GIGSTER" id={gigster.id} name={gigster.fullName} ownerId={gigster.id} className="mr-2 text-muted-foreground" />}
      </div>

      {covers.length ? <PhotoPager items={covers} label={t('Services')} photoLabel={(n) => `${t('Photo')} ${n}`} onOpen={(index) => onOpen(covers[index].id)} /> : null}

      <div className={cn('flex flex-col gap-1.5 px-4 pb-3.5', covers.length && 'pt-2.5')}>
        {covers.length ? null : chips.length ? (
          <div className="flex flex-wrap gap-1.5">
            {chips.map((label) => <span key={label} className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold">{label}</span>)}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">{t('No services listed yet.')}</p>
        )}
        {gigster.bio ? <p className="line-clamp-2 text-sm break-words">{gigster.bio}</p> : null}
        {meta ? <p className="text-xs text-muted-foreground">{meta}</p> : null}

      <div className="mt-1.5 flex gap-2.5">
        {onInvite ? (
          <Button variant="pillSoft" size={null} className="min-w-0 flex-1 gap-1.5" aria-label={t('Invite to Gig')} disabled={preview} onClick={onInvite}>
            <UserPlus aria-hidden="true" />
            {services.length > 0 ? t('Invite') : t('Invite to Gig')}
          </Button>
        ) : (
          <Link
            to={loginHref('/explore?tab=gigsters')}
            aria-label={t('Log in to Invite')}
            className={cn(buttonVariants({ variant: 'pillSoft', size: null }), 'min-w-0 flex-1 gap-1.5')}
          >
            <UserPlus aria-hidden="true" />
            {services.length > 0 ? t('Invite') : t('Log in to Invite')}
          </Link>
        )}
        {services.length > 0 ? (
          <Button variant="pill" size={null} className="min-w-0 flex-[1.5]" disabled={preview} onClick={() => onOpen()}>
            {t('Book')}
          </Button>
        ) : null}
      </div>
      </div>
    </article>
  )
}
