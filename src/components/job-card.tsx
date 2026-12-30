import { t } from '@/lib/t'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router'
import { Check, Flag, MapPin, Share2, Users } from 'lucide-react'
import { NegotiableBadge, PaymentPill, UrgencyBadge, UserBadge } from '@/components/badges'
import { GigCover } from '@/components/gig-media'
import { SaveButton, shareLink } from '@/components/listing-actions'
import { MoreMenu } from '@/components/more-menu'
import { RatingInline } from '@/components/rating'
import { ReportTargetSheet } from '@/components/report-target-sheet'
import { Button } from '@/components/ui/button'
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
  const canReport = user != null && !isOwner && user.role !== 'ADMIN'
  const [reporting, setReporting] = useState(false)
  const applicants = job.applicantCount === 1 ? t('1 applicant') : t('{0} applicants', job.applicantCount)
  const onColor = gigCover(job).kind === 'color'
  return (
    <>
    <Link
      to={`/jobs/${job.id}`}
      className="group block overflow-hidden rounded-2xl border border-border/80 bg-card shadow-card transition-all outline-none hover:border-primary/40 hover:shadow-raised focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-secondary/50"
    >
      <article>
        <div className="flex items-center gap-2 px-4 py-2">
          <button
            type="button"
            aria-label={t('View the profile of {0}', job.poster.fullName)}
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              navigate(`/gigsters/${job.poster.id}`)
            }}
            className="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <UserAvatar user={job.poster} className="size-10 text-sm" />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1">
                <span className="truncate text-sm font-bold text-foreground">{job.poster.fullName}</span>
                <UserBadge user={job.poster} />
              </span>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                {timeAgo(job.createdAt)}
                {job.poster.ratingCount > 0 ? <><span aria-hidden="true">·</span><RatingInline average={job.poster.ratingAverage} count={job.poster.ratingCount} /></> : null}
              </span>
            </span>
          </button>
          <SaveButton kind="GIG" id={job.id} name={job.title} ownerId={job.poster.id} className="-mr-2 text-muted-foreground" />
          <MoreMenu
            title={job.title}
            className="-mr-2.5"
            items={[
              { label: t('Share'), icon: Share2, onClick: () => void shareLink(`/jobs/${job.id}`, t('{0} on wegotcha', job.title)) },
              ...(canReport ? [{ label: t('Report'), icon: Flag, onClick: () => setReporting(true) }] : []),
            ]}
          />
        </div>

        <GigCover job={job} />

        <div className="flex flex-col gap-2 px-4 pt-3 pb-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="min-w-0 truncate text-xs font-medium text-muted-foreground">
              {job.sourceType === 'MERCHANT' ? t('Merchant order') : job.sourceType === 'SERVICE' ? t('Service booking') : CATEGORY_LABELS[job.category]}
            </p>
            <UrgencyBadge timing={job.timing} scheduledAt={job.scheduledAt} className="shrink-0" />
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
              <Button
                variant="pill"
                size={null}
                aria-label={t('Apply for {0}', job.title)}
                onClick={(event) => {
                  // The whole card is a link to the gig.
                  event.preventDefault()
                  event.stopPropagation()
                  onApply?.()
                }}
              >
                {t('Apply now')}
              </Button>
            )}
          </div>
        </div>
      </article>
    </Link>
    {reporting ? createPortal(<ReportTargetSheet open onClose={() => setReporting(false)} target={{ type: 'LISTING_REPORT', targetKind: 'GIG', targetId: job.id, title: job.title }} />, document.body) : null}
    </>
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
