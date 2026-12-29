import { t } from '@/lib/t'
import { WorkDirections } from '@/components/location/work-directions'
import { CodeButton } from '@/components/arrival-code'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ArrowRightLeft, Loader2, MessageCircle, Star, UserCheck, X } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ApplicationStatusBadge, NegotiableBadge } from '@/components/badges'
import { ContactBar, NO_CONTACT } from '@/components/contact-bar'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { ReportNoShowModal } from '@/components/report-no-show-modal'
import { UserAvatar } from '@/components/user-avatar'
import { useMyApplications, useRefreshAll, useCrossTabRevalidation } from '@/hooks/use-api'
import { canChat, contactShared } from '@/lib/application-access'
import { APPLICATION_STATUS_LABELS, formatPay, timeAgo } from '@/lib/format'
import { awaitingArrival, isDirectBooking, needsHiringFee, shownStatus } from '@/lib/service-booking'
import { LowBalanceNote } from '@/components/low-balance-note'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'
import type { ApplicationDTO, ApplicationStatus } from '@/types'
import { CounterOfferSheet, OfferNegotiationPanel, isMyTurn, isNegotiating } from '@/components/offer-negotiation'
import { Loading, Empty } from '@/components/explore/mine/shared'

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
  const [cancelTarget, setCancelTarget] = useState<ApplicationDTO | null>(null)
  const [reportTarget, setReportTarget] = useState<ApplicationDTO | null>(null)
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
      await api.applications.cancel(cancelTarget.id)
      toast.success(t('Application cancelled'), {
        description: t('Your pitch for "{0}" has been withdrawn.', cancelTargetTitle),
        action: {
          label: t('Explore gigs'),
          onClick: () => navigate('/explore'),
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
      await api.applications.respondToInvitation(app.id, accept)
      toast.success(accept ? t('Accepted') : t('Declined'), {
        description: accept
          ? t('The client has been notified. Contact details unlock once you are hired.')
          : t('You have been removed from this gig.'),
      })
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
          return (
          <li key={app.id}>
            <article className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <ApplicationStatusBadge status={shownStatus(app.status, app.job?.status)} />
                <span className="text-xs text-muted-foreground">{`${direct ? t('Booked') : t('Sent')} ${timeAgo(app.createdAt)}`}</span>
              </div>
              {app.job ? (
                <>
                   <div className="flex items-center gap-2">
                      <Link to={`/jobs/${app.job.id}`} className="font-bold leading-snug hover:text-[var(--accent-ink)]">
                        {app.job.title}
                      </Link>
                      {isBooking(app) && app.job.isNegotiable && <NegotiableBadge />}
                    </div>
                   <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <UserAvatar user={app.job.poster} className="size-5 text-[9px]" />
                    <span className="truncate">{app.job.poster?.fullName ?? t('Client')}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-bold text-success-ink">{formatPay(app.job.amount, app.job.compensationType)}</span>
                  </div>
                </>
              ) : null}
              {app.pitch && app.pitch !== 'Invited by client to apply for this gig.' ? (
                <p className="rounded-lg bg-secondary px-3 py-2 text-sm text-muted-foreground italic">{`"${app.pitch}"`}</p>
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
                 ) : (
                   <ContactBar contact={app.posterContact ?? NO_CONTACT} name={app.job.poster?.fullName ?? t('Client')} />
                 )
               ) : answering ? (
                 <>
                   <p className="rounded-lg border border-warning-border bg-warning-soft px-3 py-2 text-sm font-medium text-warning-ink">
                     {direct ? t('{0} booked you.', app.job?.poster?.fullName ?? t('A client')) : app.status === 'OFFERED' ? t('The client offered you this gig.') : t('The client invited you to apply.')}
                   </p>
                   <p className="text-xs text-muted-foreground">
                     {direct
                       ? t('Accept to take this booking. Contact numbers and the exact place show after you accept.')
                       : app.status === 'OFFERED'
                       ? t('Accept the offer to take the gig. Contact numbers and the exact place show once you both accept.')
                       : t('Accept the invitation and your application goes to their screening.')}
                   </p>
                   {app.job && needsHiringFee(app.job) ? <LowBalanceNote /> : null}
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
                         <Loader2 className="animate-spin" aria-hidden="true" />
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
                         <Loader2 className="animate-spin" aria-hidden="true" />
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
{app.job && app.status === 'ACCEPTED' && app.job.status === 'IN_PROGRESS' ? (
                    <>
                      {app.job.landmark ? <p className="text-xs text-muted-foreground">{t('Landmark: {0}', app.job.landmark)}</p> : null}
                      <WorkDirections job={app.job} />
                    </>
                  ) : null}
                  {app.job && app.status === 'ACCEPTED' && awaitingArrival(app.job) ? <CodeButton side="enter" kind="GIG" id={app.job.id} /> : null}
{canChat(app.status) ? (
                    <>
                      <Link to={`/messages/${app.id}`} className={cn(buttonVariants({ variant: 'outline' }), 'h-11 w-full font-bold')}>
                        <MessageCircle aria-hidden="true" />
                        {app.job ? t('Message {0}', (app.job.poster?.fullName ?? t('Client')).split(' ')[0]) : t('Message client')}
                      </Link>
                      {app.job?.status !== 'COMPLETED' && app.job?.status !== 'CANCELLED' ? (
                        <Button
                          variant="destructive"
                          className="h-11 w-full font-bold"
                          onClick={() => setCancelTarget(app)}
                          disabled={cancellingId === app.id}
                        >
                          {cancellingId === app.id ? <Loader2 className="animate-spin" aria-hidden="true" /> : <X className="size-4" />}
                          {app.status === 'ACCEPTED' ? t('Withdraw from Gig') : withdrawLabel(app)}
                        </Button>
                      ) : null}
                    </>
                  ) : null}
                  {!app.reportedByMe &&
                    app.status !== 'REJECTED' &&
                    app.job?.status !== 'COMPLETED' &&
                    (app.job?.status === 'CANCELLED' || (app.status === 'ACCEPTED' && (!app.job || awaitingArrival(app.job)))) ? (
                    <Button variant="destructive" className="h-11 w-full font-bold" onClick={() => setReportTarget(app)}>
                      {app.job?.status === 'CANCELLED' ? t('Report Client Cancelled / No-Show') : t('Report Cancelled / Client No-Show')}
                    </Button>
                  ) : null}
                  {app.status === 'PENDING' && open && (
                    <Button
                      variant="destructive"
                      className="h-11 w-full font-bold"
                      onClick={() => setCancelTarget(app)}
                      disabled={cancellingId === app.id}
                    >
                      {cancellingId === app.id ? <Loader2 className="animate-spin" aria-hidden="true" /> : <X className="size-4" />}
                      {withdrawLabel(app)}
                    </Button>
                  )}
                </div>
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
            toast.success(t('Report submitted'))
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
        description={isWithdrawing
          ? t('This cancels "{0}" and tells the client, who can report it.', cancelTargetTitle)
          : isDecliningCounter
            ? t('This declines the price and withdraws your pitch for "{0}". To keep talking, send a counteroffer instead.', cancelTargetTitle)
            : t('Your pitch for "{0}" will be withdrawn. You can apply again later if the gig is still open.', cancelTargetTitle)}
        confirmLabel={isWithdrawing ? t('Withdraw from gig') : isDecliningCounter ? t('Decline & withdraw') : t('Cancel application')}
        cancelLabel={isWithdrawing ? t('Keep it') : t('Keep application')}
        loading={cancellingId != null}
        onConfirm={cancel}
      />
    </div>
  )
}
