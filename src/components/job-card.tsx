import { t } from '@/lib/t'
import { Link, useNavigate } from 'react-router'
import { Check, MapPin, Users } from 'lucide-react'
import { NegotiableBadge, PaymentPill, UrgencyBadge, UserBadge } from '@/components/badges'
import { GigCover } from '@/components/gig-media'
import { RatingInline } from '@/components/rating'
import { UserAvatar } from '@/components/user-avatar'
import { useAuth } from '@/lib/auth'
import type { CardApply } from '@/lib/card-apply'
import { gigCover } from '@/lib/card-color'
import { APPLICATION_STATUS_LABELS, CATEGORY_LABELS, COMPENSATION_TYPE_LABELS, formatPeso, timeAgo } from '@/lib/format'
import { gigPlace } from '@/lib/geo'
import type { JobPostDTO } from '@/types'

export function JobCard({ job, apply = null, onApply }: { job: JobPostDTO; apply?: CardApply; onApply?: () => void }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const isOwner = user?.id === job.poster.id
  const applicants = job.applicantCount === 1 ? t('1 applicant') : t('{0} applicants', job.applicantCount)
  const onColor = gigCover(job).kind === 'color'
  return (
    <Link
      to={`/jobs/${job.id}`}
      className="group block overflow-hidden rounded-2xl border border-border/80 bg-card shadow-card transition-all outline-none hover:border-primary/40 hover:shadow-raised focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-secondary/50"
    >
      <article>
        <div className="flex items-center gap-2.5 px-4 py-3">
          <UserAvatar user={job.poster} className="size-10 text-sm" />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1">
              <span className="truncate text-sm font-bold text-foreground">{job.poster.fullName}</span>
              <UserBadge user={job.poster} />
            </p>
            <RatingInline average={job.poster.ratingAverage} count={job.poster.ratingCount} />
          </div>
          <span className="shrink-0 self-start pt-0.5 text-xs text-muted-foreground">{timeAgo(job.createdAt)}</span>
        </div>

        <GigCover job={job} />

        <div className="flex flex-col gap-2 px-4 pt-3 pb-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="min-w-0 truncate text-xs font-medium text-muted-foreground">
              {job.sourceType === 'MERCHANT' ? t('Merchant order') : job.sourceType === 'SERVICE' ? t('Service booking') : CATEGORY_LABELS[job.category]}
            </p>
            <UrgencyBadge timing={job.timing} className="shrink-0" />
          </div>
          {onColor ? null : (
            <h3 className="line-clamp-2 text-pretty text-lg leading-snug font-bold text-foreground [overflow-wrap:anywhere] group-hover:text-[var(--accent-ink)]">
              {job.title}
            </h3>
          )}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-xl leading-tight font-extrabold tracking-tight text-success-ink">{formatPeso(job.amount)}</span>
            <span className="text-xs font-medium text-muted-foreground">{COMPENSATION_TYPE_LABELS[job.compensationType].toLowerCase()}</span>
            {job.isNegotiable && <NegotiableBadge />}
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5 text-[var(--accent-ink)]" aria-hidden="true" />
              {isOwner ? gigPlace({ hasPlace: job.hasPlace }) : gigPlace(job)}
            </span>
            <div className="flex gap-1">
              {job.paymentMethods.map((m) => (
                <PaymentPill key={m} method={m} />
              ))}
            </div>
          </div>
          <div className="flex min-h-10 items-center justify-between gap-2 border-t border-border pt-2.5">
            {isOwner ? (
              <button
                type="button"
                aria-label={t('View applicants for {0}', job.title)}
                onClick={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                  navigate(`/explore?tab=gigs&pill=mine&gig=${job.id}`)
                }}
                className="-my-1.5 inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold text-[var(--accent-ink)] outline-none transition-colors hover:bg-[var(--accent-soft)] focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <Users className="size-3.5" aria-hidden="true" />
                {applicants}
              </button>
            ) : (
              <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                <Users className="size-3.5" aria-hidden="true" />
                {applicants}
              </span>
            )}
            {apply == null ? null : typeof apply === 'object' ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-secondary px-3 py-1.5 text-xs font-bold text-muted-foreground">
                {apply.sent === 'PENDING' ? <Check className="size-3.5" aria-hidden="true" /> : null}
                {apply.sent === 'PENDING' ? t('Applied') : APPLICATION_STATUS_LABELS[apply.sent]}
              </span>
            ) : (
              <button
                type="button"
                aria-label={t('Apply for {0}', job.title)}
                onClick={(event) => {
                  // The whole card is a link to the gig.
                  event.preventDefault()
                  event.stopPropagation()
                  onApply?.()
                }}
                className="inline-flex h-10 shrink-0 items-center rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground outline-none transition-opacity hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {t('Apply now')}
              </button>
            )}
          </div>
        </div>
      </article>
    </Link>
  )
}

export function JobCardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-border bg-card" aria-hidden="true">
      <div className="flex items-center gap-2.5 px-4 py-3">
        <div className="size-10 rounded-full bg-secondary" />
        <div className="h-4 w-1/3 rounded bg-secondary" />
      </div>
      <div className="aspect-[16/10] w-full bg-secondary" />
      <div className="flex flex-col gap-2 px-4 pt-3 pb-3.5">
        <div className="h-5 w-3/4 rounded bg-secondary" />
        <div className="h-6 w-1/3 rounded bg-secondary" />
      </div>
    </div>
  )
}
