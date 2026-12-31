import { t } from '@/lib/t'
import { WorkDirections } from '@/components/location/work-directions'
import { CodeButton } from '@/components/arrival-code'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ArrowRightLeft, Star, UserCheck, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ApplicationStatusBadge, NotChosenBadge } from '@/components/badges'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { ReportNoShowModal } from '@/components/report-no-show-modal'
import { useMyApplications, useRefreshAll, useCrossTabRevalidation } from '@/hooks/use-api'
import { useFinishedJobs } from '@/hooks/use-finished-jobs'
import { canChat, contactShared } from '@/lib/application-access'
import { APPLICATION_STATUS_LABELS, formatPay, timeAgo } from '@/lib/format'
import { awaitingArrival, isDirectBooking, canReportNow, needsHiringFee, notChosen, shownStatus } from '@/lib/service-booking'
import { LowBalanceNote } from '@/components/low-balance-note'
import { MarkDoneButton } from '@/components/work-done'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'
import type { ApplicationDTO, ApplicationStatus } from '@/types'
import { CounterOfferSheet, OfferNegotiationPanel, isMyTurn, isNegotiating } from '@/components/offer-negotiation'
import { Loading, Empty } from '@/components/explore/mine/shared'
import { BookingSummary, ContactRow } from '@/components/explore/mine/booking-card-parts'
import { gigPlace } from '@/lib/geo'
import { answered } from '@/lib/answered'
import { done } from '@/lib/done'
import { BusyIcon } from '@/components/done'

/** A direct gigster booking still awaiting the gigster's answer; the price may be countered. */
const isBooking = (app: ApplicationDTO) => app.status === 'INVITED' && app.job?.targetGigsterId != null

export function AppliedGigs({ include, emptyTitle, emptyBody, cta = t('Explore gigs'), to = '/explore' }: {
  include: (app: ApplicationDTO) => boolean
  emptyTitle: string
  emptyBody: string
  cta?: string
  to?: string
}) {
  const { data, isLoading } = useMyApplications()
  const refreshAll = useRefreshAll()
  const navigate = useNavigate()
  useFinishedJobs('gigster', data?.content.filter((a) => a.status === 'ACCEPTED').map((a) => a.job), (jobId) => navigate(`/jobs/${jobId}?rate=1`))
  const [cancelTarget, setCancelTarget] = useState<ApplicationDTO | null>(null)
  const [reportTarget, setReportTarget] = useState<ApplicationDTO | null>(null)
  const [reason, setReason] = useState('')
  const [reporting, setReporting] = useState(false)
  const [cancellingId, setCancellingId] = useState<number | null>(null)
  const [responding, setResponding] = useState<{ id: number; accept: boolean } | null>(null)
  const [counterTarget, setCounterTarget] = useState<ApplicationDTO | null>(null)
  const [filter, setFilter] = useState<'ALL' | ApplicationStatus>('ALL')
  const apps = (data?.content ?? []).filter(include)
  const filteredApps =
    filter === 'ALL'
      ? apps
      : filter === 'PENDING'
        ? apps.filter((a) => a.status === 'PENDING' || a.status === 'INVITED')
        : apps.filter((a) => a.status === filter)
  const cancelTargetTitle = useMemo(() => cancelTarget?.job?.title ?? t('this gig'), [cancelTarget])
  const isWithdrawing = cancelTarget?.status === 'ACCEPTED'
  const arrived = isWithdrawing && cancelTarget?.job?.status === 'IN_PROGRESS' && Boolean(cancelTarget.job.arrivedAt)
  const isDecliningCounter = cancelTarget != null && isMyTurn(cancelTarget, 'APPLICANT')
  // While negotiating, cancelling means declining their counteroffer or withdrawing your own price.
  const withdrawLabel = (app: ApplicationDTO) =>
    !isNegotiating(app) ? t('Cancel') : isMyTurn(app, 'APPLICANT') ? t('Decline') : t('Withdraw Application')

  useCrossTabRevalidation(refreshAll)

  if (isLoading) return <Loading />
  if (apps.length === 0) {
    return <Empty title={emptyTitle} body={emptyBody} cta={cta} to={to} />
  }

  async function cancel() {
    if (!cancelTarget) return
    setCancellingId(cancelTarget.id)
    try {
      await api.applications.cancel(cancelTarget.id, arrived ? reason.trim() : undefined)
      await done(t('Application cancelled'), {
        gone: true,
        description: t('Your pitch for "{0}" has been withdrawn.', cancelTargetTitle),
        action: {
          label: t('Explore gigs'),
          onPress: () => navigate('/explore'),
        },
      })
      setCancelTarget(null)
      await refreshAll()
    } catch (e) {
      toast.error(t('Could not cancel application'), { description: e instanceof Error ? e.message : t('Please try again.') })
    } finally {
      setCancellingId(null)
    }
  }

  async function respond(app: ApplicationDTO, accept: boolean) {
    setResponding({ id: app.id, accept })
    try {
      await answered(await api.applications.respondToInvitation(app.id, accept), accept)
      await refreshAll()
    } catch (e) {
      toast.error(accept ? t('Could not accept invitation') : t('Could not decline invitation'), {
        description: e instanceof Error ? e.message : t('Please try again.'),
      })
    } finally {
      setResponding(null)
    }
  }

  return (
    <div className="flex flex-col gap-4 px-4 pt-4 pb-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-wide">{t('Filter by status')}</h2>
        <Select
          value={filter}
          onValueChange={(v) => setFilter((v as 'ALL' | ApplicationStatus) ?? 'ALL')}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder={t('All')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t('All')}</SelectItem>
            <SelectItem value="INVITED">{t('Invited')}</SelectItem>
            <SelectItem value="PENDING">{t('Pending')}</SelectItem>
            <SelectItem value="SCREENING">{t('Screening')}</SelectItem>
            <SelectItem value="ACCEPTED">{t('Accepted')}</SelectItem>
            <SelectItem value="REJECTED">{t('Declined')}</SelectItem>
            <SelectItem value="CANCELLED">{t('Cancelled')}</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <ul className="flex flex-col gap-3">
        {filteredApps.length === 0 ? (
          <li className="rounded-2xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
            {t('No {0}.', filter !== 'ALL' ? APPLICATION_STATUS_LABELS[filter as ApplicationStatus].toLowerCase() : t('applications'))}
          </li>
        ) : null}
        {filteredApps.map((app) => {
          const direct = app.job ? isDirectBooking(app.job) : false
          // An invitation on a gig that is already over can no longer be answered.
          const open = !app.job || app.job.status === 'OPEN'
          const answering = open && (app.status === 'INVITED' || app.status === 'OFFERED')
          // Only the hired person has somebody to report. Same rule as the server.
          const canReport = !app.reportedByMe && app.status === 'ACCEPTED' && app.job?.acceptedApplicationId === app.id &&
            (app.job.status === 'CANCELLED' || (awaitingArrival(app.job) && canReportNow(app.job)))
          const pitch = app.pitch === 'Invited by client to apply for this gig.' ? null : app.pitch
          const over = app.status === 'REJECTED' || app.status === 'CANCELLED' || app.job?.status === 'CANCELLED'
          const hasMore = !over || Boolean(pitch || app.quoteAmount || canReport)
          const working = app.status === 'ACCEPTED' && app.job?.status === 'IN_PROGRESS'
          return (
          <li key={app.id}>
            <article className="overflow-hidden rounded-2xl border border-border bg-card">
              <div className="flex items-center justify-between gap-2 px-4 py-3">
                {notChosen(app, app.job) ? <NotChosenBadge /> : <ApplicationStatusBadge status={shownStatus(app.status, app.job?.status)} />}
                <span className="text-xs text-muted-foreground">{`${direct ? t('Booked') : t('Sent')} ${timeAgo(app.createdAt)}`}</span>
              </div>
              {app.job ? (
                <BookingSummary
                  job={app.job}
                  label={direct ? t('Booked you') : t('Posted by')}
                  person={app.job.poster}
                  place={app.job.landmark || gigPlace(app.job)}
                  negotiable={isBooking(app) && Boolean(app.job.isNegotiable)}
                />
              ) : null}
              <ContactRow
                name={app.job?.poster?.fullName ?? t('Client')}
                phone={contactShared(app.status) && app.job?.status !== 'COMPLETED' ? app.posterContact?.phoneNumber : null}
                chatId={canChat(app.status) ? app.id : null}
                to={working ? app.job?.location : null}
              />
              {hasMore ? (
              <div className="flex flex-col gap-3 border-t border-border p-4">
              {pitch ? (
                <p className="rounded-lg bg-secondary px-3 py-2 text-sm text-muted-foreground italic">{`"${pitch}"`}</p>
              ) : null}
              {app.job && isNegotiating(app) && (app.status === 'PENDING' || app.status === 'SCREENING' || isBooking(app)) && app.job.status === 'OPEN' ? (
                <OfferNegotiationPanel
                  app={app}
                  viewer="APPLICANT"
                  booking={isBooking(app)}
                  fixedPrice={isBooking(app) && !app.job.isNegotiable}
                  budget={app.job.amount}
                  compensationType={app.job.compensationType}
                  onChanged={refreshAll}
                />
              ) : app.quoteAmount ? (
                <p className="text-xs font-semibold text-muted-foreground">
                  {`${app.offerStatus === 'ACCEPTED' ? t('Agreed price') : app.offerBy === 'POSTER' ? t('Client\'s price') : t('Your price')}: ${formatPay(app.quoteAmount, app.job?.compensationType ?? 'FIXED')}`}
                </p>
              ) : null}
               {contactShared(app.status) && app.job ? (
                 app.job.status === 'COMPLETED' ? (
                   <p className="flex items-center gap-1.5 text-sm font-semibold text-success-ink">
                     <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                     {t('{0} completed. Great work!', direct ? t('Booking') : t('Gig'))}
                   </p>
                 ) : null
               ) : answering ? (
                 <>
                   {direct ? null : (
                   <p className="rounded-lg border border-warning-border bg-warning-soft px-3 py-2 text-sm font-medium text-warning-ink">
                     {app.status === 'OFFERED' ? t('The client offered you this gig.') : t('The client invited you to apply.')}
                   </p>
                   )}
                   <p className="text-xs text-muted-foreground">
                     {direct
                       ? t('Accept to take this booking. Contact numbers and the exact place show after you accept.')
                       : app.status === 'OFFERED'
                       ? t('Accept the offer to take the gig. Contact numbers and the exact place show once you both accept.')
                       : t('Accept the invitation and your application goes to their screening.')}
                   </p>
                   {app.job && needsHiringFee(app.job) ? <LowBalanceNote price={app.quoteAmount ?? app.job.amount} /> : null}
                 </>
               ) : !open ? null : app.status === 'PENDING' ? (
                 <p className="text-xs text-muted-foreground">{t('🔒 Messaging unlocks when the client screens you. Contact numbers and the exact place show once you both accept.')}</p>
               ) : app.status === 'SCREENING' ? (
                 <p className="text-xs text-muted-foreground">{t('You can message the client. Contact numbers and the exact place show once you both accept.')}</p>
               ) : null}
               <div className="flex flex-col gap-2">
                 {answering ? (
                   <div className={cn('grid w-full gap-2', isBooking(app) && isNegotiating(app) ? 'grid-cols-1' : 'grid-cols-2')}>
                     <Button
                       variant="destructive"
                       className="h-11 font-bold"
                       onClick={() => respond(app, false)}
                       disabled={responding?.id === app.id}
                     >
                       {responding?.id === app.id && !responding.accept ? (
                         <BusyIcon />
                       ) : (
                         <X className="size-4" />
                       )}
                       {t('Decline')}
                     </Button>
                     {isBooking(app) && isNegotiating(app) ? null : (
                     <Button
                       className="h-11 font-bold"
                       onClick={() => respond(app, true)}
                       disabled={responding?.id === app.id}
                     >
                       {responding?.id === app.id && responding.accept ? (
                         <BusyIcon />
                       ) : (
                         <UserCheck className="size-4" />
                       )}
                       {direct ? t('Accept booking') : app.status === 'OFFERED' ? t('Accept Offer') : t('Accept Invitation')}
                     </Button>
                     )}
                   </div>
                 ) : null}
                 {isBooking(app) && app.job?.isNegotiable && !isNegotiating(app) && app.job?.status === 'OPEN' ? (
                   <Button variant="outline" className="h-11 w-full font-bold" onClick={() => setCounterTarget(app)} disabled={responding?.id === app.id}>
                     <ArrowRightLeft className="size-4" aria-hidden="true" />
                     {t('Counter Offer')}
                   </Button>
                 ) : null}
                  {/* With a pin, Directions is in the row above; without one this says to ask in chat. */}
                  {app.job && working && !app.job.location ? <WorkDirections job={app.job} /> : null}
                  {app.job && app.status === 'ACCEPTED' && awaitingArrival(app.job) ? <CodeButton side="enter" kind="GIG" id={app.job.id} /> : null}
                  {app.job && app.status === 'ACCEPTED' ? <MarkDoneButton job={app.job} /> : null}
                  {canChat(app.status) && app.job?.status !== 'COMPLETED' && app.job?.status !== 'CANCELLED' ? (
                    <Button
                      variant="destructive"
                      className="h-11 w-full font-bold"
                      onClick={() => { setReason(''); setCancelTarget(app) }}
                      disabled={cancellingId === app.id}
                    >
                      {cancellingId === app.id ? <BusyIcon /> : <X className="size-4" />}
                      {app.status === 'ACCEPTED' ? t('Withdraw from Gig') : withdrawLabel(app)}
                    </Button>
                  ) : null}
                  {canReport ? (
                    <Button variant="destructive" className="h-11 w-full font-bold" onClick={() => setReportTarget(app)}>
                      {app.job?.status === 'CANCELLED' ? t('Report Client Cancelled / No-Show') : t('Report Cancelled / Client No-Show')}
                    </Button>
                  ) : null}
                  {app.status === 'PENDING' && open && (
                    <Button
                      variant="destructive"
                      className="h-11 w-full font-bold"
                      onClick={() => { setReason(''); setCancelTarget(app) }}
                      disabled={cancellingId === app.id}
                    >
                      {cancellingId === app.id ? <BusyIcon /> : <X className="size-4" />}
                      {withdrawLabel(app)}
                    </Button>
                  )}
                </div>
              </div>
              ) : null}
            </article>
          </li>
          )
        })}
      </ul>

      {counterTarget?.job ? (
        <CounterOfferSheet
          open
          onClose={() => setCounterTarget(null)}
          applicationId={counterTarget.id}
          offerId={null}
          budget={counterTarget.job.amount}
          current={counterTarget.job.amount}
          compensationType={counterTarget.job.compensationType}
          baseLabel="Booker's price"
          onSent={refreshAll}
        />
      ) : null}

      <ReportNoShowModal
        open={reportTarget != null}
        onOpenChange={(o) => !o && setReportTarget(null)}
        who={t('Client')}
        loading={reporting}
        onSubmit={async (report) => {
          if (!reportTarget) return
          setReporting(true)
          try {
            await api.applications.reportNoShow(reportTarget.id, report)
            await done(t('Report submitted'))
            setReportTarget(null)
            await refreshAll()
          } finally {
            setReporting(false)
          }
        }}
      />
      <ConfirmDialog
        open={cancelTarget != null}
        onOpenChange={(open) => !open && setCancelTarget(null)}
        intent="destructive"
        title={isWithdrawing ? t('Withdraw from gig?') : isDecliningCounter ? t('Decline their counteroffer?') : t('Cancel your application?')}
        description={arrived
          ? t('You already arrived. The client and an admin will see your reason. This cannot be undone.')
          : isWithdrawing
          ? t('This cancels "{0}" and tells the client, who can report it.', cancelTargetTitle)
          : isDecliningCounter
            ? t('This declines the price and withdraws your pitch for "{0}". To keep talking, send a counteroffer instead.', cancelTargetTitle)
            : t('Your pitch for "{0}" will be withdrawn. You can apply again later if the gig is still open.', cancelTargetTitle)}
        confirmLabel={isWithdrawing ? t('Withdraw from gig') : isDecliningCounter ? t('Decline & withdraw') : t('Cancel application')}
        cancelLabel={isWithdrawing ? t('Keep it') : t('Keep application')}
        loading={cancellingId != null}
        disabled={arrived && !reason.trim()}
        onConfirm={cancel}
      >
        {arrived ? (
          <div className="flex flex-col gap-2">
            <Label htmlFor="withdraw-reason">{t('Reason')}</Label>
            <Textarea id="withdraw-reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={300} disabled={cancellingId != null} placeholder={t('The work is not what we agreed on...')} />
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  )
}
