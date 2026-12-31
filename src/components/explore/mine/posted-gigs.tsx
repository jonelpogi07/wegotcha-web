import { t } from '@/lib/t'
import { GigCover } from '@/components/gig-media'
import { gigCover } from '@/lib/card-color'
import { gigPlace } from '@/lib/geo'
import { CodeButton } from '@/components/arrival-code'
import { awaitingArrival, cancelGigNote, declinedLine, isDirectBooking, isServiceBooking, canReportNow, reportNote } from '@/lib/service-booking'
import { useCallback, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useSWRConfig } from 'swr'
import { toast } from 'sonner'
import { CheckCircle2, ChevronDown, MapPin, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { JobStatusBadge, NegotiableBadge } from '@/components/badges'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { ReportNoShowModal } from '@/components/report-no-show-modal'
import { RatingModal } from '@/components/rating-modal'
import { NotFinishedButton } from '@/components/work-done'
import { useJobApplications, useMyJobs, useRefreshAll, useCrossTabRevalidation, useMyJobReview } from '@/hooks/use-api'
import { useFinishedJobs } from '@/hooks/use-finished-jobs'
import { formatPay, formatSchedule, timeAgo } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/auth'
import { parseManilaDateTime } from '@/lib/date-time'
import { api } from '@/services/api'
import type { ApplicationDTO, JobPostDTO, UserSummaryDTO } from '@/types'
import { usePostJobModal } from '@/context/PostJobModalContext'
import { Loading, Empty } from '@/components/explore/mine/shared'
import { MyOrders } from '@/components/explore/mine/my-orders'
import { BookingSummary, ContactRow } from '@/components/explore/mine/booking-card-parts'
import { ApplicantRow } from '@/components/explore/mine/applicant-row'
import { done } from '@/lib/done'
import { BusyIcon } from '@/components/done'

export function PostedGigs({ include, emptyTitle, emptyBody, cta, to, showOrders = false }: {
  include: (job: JobPostDTO) => boolean
  emptyTitle: string
  emptyBody: string
  /** Where an empty list sends the person; without it, to posting a gig. */
  cta?: string
  to?: string
  showOrders?: boolean
}) {
  const { data, isLoading } = useMyJobs()
  const navigate = useNavigate()
  useFinishedJobs('client', data?.content, (jobId) => navigate(`/jobs/${jobId}?rate=1`))
  const { open: openPostJob } = usePostJobModal()
  const { mutate: globalMutate } = useSWRConfig()
  const [filter, setFilter] = useState<'ALL' | 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'>('ALL')
  const [params] = useSearchParams()
  // ?gig=<id> deep links from Explore straight into that gig's applicants panel.
  const [expandedIds, setExpandedIds] = useState<Set<number>>(() => {
    const gigId = Number(params.get('gig'))
    return Number.isInteger(gigId) && gigId > 0 ? new Set([gigId]) : new Set()
  })
  const toggleExpanded = useCallback((id: number) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const revalidateMyJobs = useCallback(() => void globalMutate('/jobs/mine'), [globalMutate])
  useCrossTabRevalidation(revalidateMyJobs)

  if (isLoading) return <Loading />
  const jobs = (data?.content ?? []).filter(include)
  if (jobs.length === 0) {
    // A paid order has no gig until the store accepts, so the orders list must show here too.
    return (
      <>
        {showOrders ? <div className="px-4 pt-4"><MyOrders /></div> : null}
        <Empty title={emptyTitle} body={emptyBody} cta={cta ?? t('Post a gig')} to={to} onClick={to ? undefined : () => openPostJob()} />
      </>
    )
  }
  const filteredJobs = filter === 'ALL' ? jobs : jobs.filter((j) => j.status === filter)

  if (filter !== 'ALL' && filteredJobs.length === 0) {
    const statusMessages: Record<string, string> = {
      OPEN: t('No open gigs'),
      IN_PROGRESS: t('No in-progress gigs'),
      COMPLETED: t('No completed gigs'),
      CANCELLED: t('No cancelled gigs'),
    }
    return (
      <div className="flex flex-col gap-5 px-4 pt-4 pb-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-wide">{t('Filter by status')}</h2>
          <Select
            value={filter}
            onValueChange={(v) => setFilter((v as 'ALL' | 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED') ?? 'ALL')}
          >
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder={t('All')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{t('All')}</SelectItem>
              <SelectItem value="OPEN">{t('Open')}</SelectItem>
              <SelectItem value="IN_PROGRESS">{t('In Progress')}</SelectItem>
              <SelectItem value="COMPLETED">{t('Completed')}</SelectItem>
              <SelectItem value="CANCELLED">{t('Cancelled')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="mx-4 mt-4 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
          <p className="font-semibold">{statusMessages[filter]}</p>
          <p className="text-sm text-muted-foreground">
            {filter === 'OPEN' && t('Your open gigs will appear here.')}
            {filter === 'IN_PROGRESS' && t('Gigs you\'re currently working on will appear here.')}
            {filter === 'COMPLETED' && t('Your completed gigs will appear here.')}
            {filter === 'CANCELLED' && t('Cancelled gigs will appear here.')}
          </p>
        </div>
      </div>
    )
  }

  const groups = [
    { label: t('Open'), items: filteredJobs.filter((j) => j.status === 'OPEN') },
    { label: t('In Progress'), items: filteredJobs.filter((j) => j.status === 'IN_PROGRESS') },
    { label: t('Completed'), items: filteredJobs.filter((j) => j.status === 'COMPLETED') },
    { label: t('Cancelled'), items: filteredJobs.filter((j) => j.status === 'CANCELLED') },
  ].filter((g) => g.items.length)

  return (
    <div className="flex flex-col gap-5 px-4 pt-4 pb-6">
      {showOrders ? <MyOrders /> : null}
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-wide">{t('Filter by status')}</h2>
        <Select
          value={filter}
          onValueChange={(v) => setFilter((v as 'ALL' | 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED') ?? 'ALL')}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder={t('All')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t('All')}</SelectItem>
            <SelectItem value="OPEN">{t('Open')}</SelectItem>
            <SelectItem value="IN_PROGRESS">{t('In Progress')}</SelectItem>
            <SelectItem value="COMPLETED">{t('Completed')}</SelectItem>
            <SelectItem value="CANCELLED">{t('Cancelled')}</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {groups.map((g) => (
        <section key={g.label} aria-label={g.label} className="flex flex-col gap-3">
          <h2 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">{`${g.label} (${g.items.length})`}</h2>
          {g.items.map((job) => (
            <PostedJobCard key={job.id} job={job} isExpanded={expandedIds.has(job.id)} onToggle={() => toggleExpanded(job.id)} />
          ))}
        </section>
      ))}
    </div>
  )
}

function applicantRank(app: ApplicationDTO) {
  switch (app.status) {
    case 'INVITED':
      return 0
    case 'OFFERED':
      return 1
    case 'ACCEPTED':
      return 2
    case 'SCREENING':
      return 3
    case 'PENDING':
      return 4
    default:
      return 5
  }
}

function PostedJobCard({ job, isExpanded, onToggle }: { job: JobPostDTO; isExpanded: boolean; onToggle: () => void }) {
  const [reviewOpen, setReviewOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [reason, setReason] = useState('')
  const [unlockingScreening, setUnlockingScreening] = useState(false)
  const { user } = useAuth()
  const isDirectService = isServiceBooking(job)
  const isDirect = isDirectBooking(job)
  const worker = isDirectService ? t('Provider') : t('Gigster')
  const screeningUnlocked = isDirect || Boolean(job.isScreened)
  const { data: applicationsPage, isLoading } = useJobApplications(
    job.id,
    isExpanded,
  )
  const applications = applicationsPage?.content ?? []
  const accepted = applications.find((a) => a.status === 'ACCEPTED')
  // When the gigster cancels an accepted gig, the application becomes CANCELLED and the job becomes CANCELLED.
  // Keep a reference to it so the client can still report the gigster for a refund.
  const gigsterCancelledApp = applications.find((a) => a.status === 'CANCELLED' && job.status === 'CANCELLED' && a.id === job.acceptedApplicationId)
  const reportedApplication = applications.find((a) => job.reportId && a.id === job.reportId)
  const targetApplication = accepted ?? gigsterCancelledApp ?? reportedApplication
  const inProgress = job.status === 'IN_PROGRESS'
  const arrived = inProgress && job.arrivedAt != null
  const completed = job.status === 'COMPLETED'
  const canReport = !!targetApplication && !job.reportedByMe
  const visibleApps = applications
    .filter((a) => a.status !== 'REJECTED' && a.status !== 'CANCELLED' && (!inProgress || a.status === 'ACCEPTED'))
    .sort((a, b) => applicantRank(a) - applicantRank(b) || b.createdAt.localeCompare(a.createdAt))
  const cover = gigCover(job).kind
  const panelId = `applicants-${job.id}`
  const refreshAll = useRefreshAll()
  const canCancel = job.status === 'OPEN' || job.status === 'IN_PROGRESS'
  const applicationsList = applications
  const applicantCount = isExpanded && applicationsPage
    ? applicationsList.filter((a) => a.status !== 'REJECTED' && a.status !== 'CANCELLED').length
    : job.applicantCount ?? 0
  const appealDeadline = parseManilaDateTime(job.appealDeadline)
  const reportWindowOpen = appealDeadline ? appealDeadline.getTime() > Date.now() : false
  
    // Load reviews for this job (to show rating status)
  const { data: myReviewForJob } = useMyJobReview(job.status === 'COMPLETED' ? job.id : undefined)
  const hasRatedByMe = !!myReviewForJob
  
  // Get the counterparty (gigster for client, client for gigster)
  const counterparty: UserSummaryDTO = accepted?.applicant ?? job.poster ?? { id: 0, fullName: '', avatarUrl: null, ratingAverage: 0, ratingCount: 0, completedGigs: 0, firstName: '', lastName: '', barangay: '', city: '', phoneVerified: false }

  async function cancel() {
    setCancelling(true)
    try {
      const updated = await api.jobs.cancel(job.id, reason.trim())
      const refunded = Boolean(updated.gigCoinRefunded)
      await done(isDirect ? t('Booking cancelled') : t('Gig cancelled'), {
        gone: true,
        description: refunded
          ? t('The applicable GigCoin refund has been returned to your balance.')
          : cancelGigNote(job),
      })
      setConfirmCancel(false)
      await refreshAll()
    } catch (e) {
      toast.error(t('Could not cancel gig'), { description: e instanceof Error ? e.message : t('Please try again.') })
    } finally {
      setCancelling(false)
    }
  }

  async function unlockScreening() {
    setUnlockingScreening(true)
    try {
      await api.jobs.screen(job.id)
      await done(t('Applicants shown'), {
        description: t('You can now review applicants. Screening is free.'),
      })
      if (!isExpanded) onToggle()
      await refreshAll()
    } catch (e) {
      toast.error(t('Could not unlock screening'), { description: e instanceof Error ? e.message : t('Please try again.') })
    } finally {
      setUnlockingScreening(false)
    }
  }

  const cancelButton = canCancel ? (
    <div className="mt-2 flex flex-col gap-1">
      <Button
        variant="destructive"
        className="h-11 font-semibold"
        onClick={() => setConfirmCancel(true)}
        disabled={cancelling}
      >
        <X className="size-4" />
        {isDirect ? t('Cancel booking') : t('Cancel Gig')}
      </Button>
      <p className="text-xs leading-relaxed text-muted-foreground">{cancelGigNote(job)}</p>
    </div>
  ) : null

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex flex-col gap-2 px-4 py-3">
        <div className="flex items-center gap-3">
          <JobStatusBadge status={job.status} />
          <span className="ml-auto text-xs text-muted-foreground">{timeAgo(job.createdAt)}</span>
          {job.status === 'OPEN' && (
            <Link
              to={`/jobs/${job.id}/edit`}
              className="text-xs font-medium text-muted-foreground hover:text-[var(--accent-ink)] underline underline-offset-4"
              aria-label={t('Edit {0}', job.title)}
            >
              {t('Edit')}
            </Link>
          )}
        </div>
        {job.status === 'CANCELLED' && (
          <p className="text-xs text-muted-foreground">
            {declinedLine(job) ?? (job.gigCoinRefunded
              ? t('1 GigCoin refunded to your balance.')
              : job.reportId
                ? t('Reported · appeal window {0}', reportWindowOpen ? t('open') : t('closed'))
                : '')}
          </p>
        )}
      </div>

      {isDirect ? (
        <>
          <BookingSummary
            job={job}
            label={t('You booked')}
            person={job.booked ? { id: job.targetGigsterId ?? job.targetProviderId ?? 0, fullName: job.booked.name, avatarUrl: job.booked.avatarUrl } : null}
            place={job.landmark || gigPlace({ hasPlace: job.hasPlace })}
            negotiable={Boolean(job.isNegotiable)}
          />
          <ContactRow name={job.booked?.name ?? ''} phone={job.booked?.phone} chatId={inProgress || completed ? job.acceptedApplicationId : null} />
        </>
      ) : (
        <>
          {/* The same picture or color other people see in the feed. */}
          <Link to={`/jobs/${job.id}`} className="block outline-none hover:text-[var(--accent-ink)] focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50">
            <GigCover job={job} />
            {cover === 'color' ? null : (
              <h3 className={cn('px-4 text-lg leading-snug font-bold [overflow-wrap:anywhere]', cover === 'photos' && 'pt-3')}>{job.title}</h3>
            )}
          </Link>
          <div className={cn('px-4 pb-3.5', cover === 'color' ? 'pt-3' : 'pt-1.5')}>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span className="text-xl leading-tight font-extrabold tracking-tight text-success-ink">{formatPay(job.amount, job.compensationType)}</span>
              {job.isNegotiable && <NegotiableBadge />}
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3" aria-hidden="true" />
                {job.landmark || gigPlace({ hasPlace: job.hasPlace })}
              </span>
              <span>{formatSchedule(job)}</span>
            </div>
          </div>
        </>
      )}

      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isExpanded}
        aria-controls={panelId}
        className="flex w-full items-center justify-between border-t border-border bg-secondary/50 px-4 py-3 text-sm font-semibold hover:bg-secondary"
      >
        <span>
          {isDirect ? t('Details') : job.status === 'OPEN'
            ? t('{0} applicant{1}', applicantCount, applicantCount === 1 ? '' : 's')
            : inProgress
              ? t('Accepted applicant')
              : t('Applicants')}
          {job.status === 'OPEN' && !isDirect && applicantCount > 0 ? (
            <span className="ml-2 rounded-full bg-primary px-1.5 py-0.5 text-[10px] text-primary-foreground">{t('Review')}</span>
          ) : null}
        </span>
        <ChevronDown className={cn('size-4 transition-transform', isExpanded && 'rotate-180')} aria-hidden="true" />
      </button>

      {job.status === 'OPEN' && !isDirect && !job.isScreened && applicantCount > 0 ? (
        <div className="flex items-center justify-between gap-3 border-t border-border bg-primary-soft/40 px-4 py-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold">{t('See who applied')}</p>
            <p className="text-xs text-muted-foreground">
              {t('Free. Shows names, photos and pitches.')}
            </p>
          </div>
          <Button className="shrink-0" disabled={unlockingScreening} onClick={() => void unlockScreening()}>
            {unlockingScreening ? <BusyIcon className="size-4" /> : null}
            {t('Show applicants')}
          </Button>
        </div>
      ) : null}

      {isExpanded ? (
        <div id={panelId} className="flex flex-col gap-3 border-t border-border p-4">
          {isLoading ? (
            <Loading />
          ) : !applications.length ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              {job.status === 'CANCELLED'
                ? t('No pitches received — this gig has been cancelled.')
                : t('No pitches yet. Urgent gigs usually get pitches within the hour.')}
            </p>
          ) : visibleApps.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              {inProgress ? t('No accepted applicant for this gig yet.') : t('No active applicants for this gig.')}
            </p>
) : (
            <>
              {!screeningUnlocked ? (
                <p className="text-xs text-muted-foreground">
                  {t('Tap Show applicants to see names, photos and pitches.')}
                </p>
              ) : null}
              {visibleApps.map((app) => (
                <ApplicantRow key={app.id} app={app} job={job} locked={!screeningUnlocked} />
              ))}
               {accepted && awaitingArrival(job) ? (
                 <>
                   <CodeButton side="show" kind="GIG" id={job.id} />
                   <p className="text-xs text-muted-foreground">{t('Show it when your {0} arrives. You can complete the gig after that.', worker.toLowerCase())}</p>
                 </>
               ) : null}
               {accepted && inProgress && job.arrivedAt ? (
                 <Button className="h-11 font-bold" onClick={() => setReviewOpen(true)}>
                   <CheckCircle2 aria-hidden="true" />
                   {t('Mark Completed & Rate')}
                 </Button>
               ) : null}
               {accepted ? <NotFinishedButton job={job} /> : null}
               {canReport && awaitingArrival(job) && canReportNow(job) ? (
                 <Button variant="destructive" className="h-11 font-semibold" onClick={() => setReportOpen(true)}>
                   {t('Report Cancelled / {0} No-Show', worker)}
                 </Button>
               ) : null}
               {canReport && awaitingArrival(job) ? (
                 <p className="text-xs text-muted-foreground">
                   {canReportNow(job) ? reportNote() : t('You can report a no-show after the start time.')}
                 </p>
               ) : null}
               {canReport && job.status === 'CANCELLED' && !job.reportId ? (
                 <Button variant="destructive" className="h-11 font-semibold" onClick={() => setReportOpen(true)}>
                   {t('Report {0} Cancelled', worker)}
                 </Button>
               ) : null}
               {canReport && job.status === 'CANCELLED' && !job.reportId ? (
                 <p className="text-xs text-muted-foreground">
                   {reportNote()}
                 </p>
               ) : null}
                {job.reportId && !job.reportedByMe ? (
                  <p className="text-xs text-muted-foreground">
                    {t('A report is already open for this gig. Follow it in your messages.')}
                  </p>
                ) : null}
            </>
          )}
          {isDirect ? null : cancelButton}
        </div>
      ) : null}
      {/* A booking has nobody else to look at, so its Cancel is always in sight. */}
      {isDirect && cancelButton ? <div className="border-t border-border px-4 pb-4 pt-2">{cancelButton}</div> : null}

              {accepted ? (
         <RatingModal
           job={job}
           counterparty={accepted.applicant}
           open={reviewOpen}
           onOpenChange={setReviewOpen}
           hasRatedByMe={hasRatedByMe}
           myReview={myReviewForJob ?? null}
         />
       ) : null}
       {completed && counterparty && !hasRatedByMe && user && user.id !== job.poster.id ? (
         // Gigster can rate client after completion
         <RatingModal
           job={job}
           counterparty={job.poster}
           open={reviewOpen}
           onOpenChange={setReviewOpen}
           hasRatedByMe={hasRatedByMe}
           myReview={myReviewForJob ?? null}
         />
       ) : null}<ReportNoShowModal
          open={reportOpen}
          onOpenChange={setReportOpen}
          who={worker}
          loading={reporting}
          onSubmit={async (report) => {
            setReporting(true)
            try {
              await api.jobs.reportNoShow(job.id, report)
              await done(t('Report submitted'))
              setReportOpen(false)
              await refreshAll()
            } finally {
              setReporting(false)
            }
          }}
        />
      <ConfirmDialog
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        intent="destructive"
        title={isDirect ? t('Cancel this booking?') : t('Cancel this gig?')}
        description={arrived ? t('The {0} already arrived. They and an admin will see your reason. This cannot be undone.', worker.toLowerCase()) : isDirect ? t('The {0} will be told. {1} This cannot be undone.', worker.toLowerCase(), cancelGigNote(job)) : t('This will stop new pitches and notify applicants. This action cannot be undone.')}
        confirmLabel={isDirect ? t('Yes, cancel booking') : t('Yes, cancel gig')}
        cancelLabel={isDirect ? t('Keep booking') : t('Keep gig')}
        loading={cancelling}
        disabled={arrived && !reason.trim()}
        onConfirm={cancel}
      >
        {arrived ? (
          <div className="flex flex-col gap-2">
            <Label htmlFor={`cancel-reason-${job.id}`}>{t('Reason')}</Label>
            <Textarea id={`cancel-reason-${job.id}`} value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={300} disabled={cancelling} placeholder={t('We agreed on different work...')} />
          </div>
        ) : null}
      </ConfirmDialog>
    </article>
  )
}
