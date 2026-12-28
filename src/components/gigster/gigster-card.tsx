import { t } from '@/lib/t'
import { Link } from 'react-router'
import { loginHref } from '@/components/require-auth'
import { aboutKm } from '@/lib/geo'
import type { JobCategory, NearbyGigsterDTO } from '@/types'
import { CATEGORY_LABELS, formatPeso, livesIn, RATE_TYPE_VIEW_LABELS, WEEKDAYS } from '@/lib/format'
import { plural } from '@/lib/plural'
import { RatingInline } from '@/components/rating'
import { UserBadge } from '@/components/badges'
import { PhotoPager } from '@/components/photo-pager'
import { UserAvatar } from '@/components/user-avatar'
import { serviceCovers } from '@/lib/service-covers'
import { cn } from '@/lib/utils'

export function GigsterCard({
  gigster,
  onOpen,
  onInvite,
}: {
  gigster: NearbyGigsterDTO
  /** With a service id, the profile opens at that service. */
  onOpen: (serviceId?: number) => void
  /** Omitted when signed out: the invite action then links to login. */
  onInvite?: () => void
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
      <button type="button" onClick={() => onOpen()} className="flex w-full items-center gap-2.5 px-4 py-3 text-left">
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

      <div className="mt-1.5 flex gap-2">
        {services.length > 0 ? (
          <button
            type="button"
            className="flex-1 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground"
            onClick={() => onOpen()}
          >
            {t('Book')}
          </button>
        ) : null}
        {onInvite ? (
          <button
            type="button"
            className="flex-1 rounded-xl border border-border px-4 py-2 text-sm font-bold"
            onClick={onInvite}
          >
            {t('Invite to Gig')}
          </button>
        ) : (
          <Link
            to={loginHref('/explore?tab=gigsters')}
            className="flex-1 rounded-xl border border-border px-4 py-2 text-center text-sm font-bold"
          >
            {t('Log in to Invite')}
          </Link>
        )}
      </div>
      </div>
    </article>
  )
}
