import { t } from '@/lib/t'
import { usePostJobModal } from '@/context/PostJobModalContext'
import { canPostAgain, postAgainFields } from '@/lib/post-again'
import { CodeButton } from '@/components/arrival-code'
import { useCallback, useRef, useState } from 'react'
import { canChat, contactShared } from '@/lib/application-access'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  HelpCircle,
  Hourglass,
  Landmark,
  
  MapPin,
  MessageCircle,
  Send,
  Users,
  X } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { Button } from '@/components/ui/button'
import { GigGallery } from '@/components/gig-media'
import { PhotoLightbox, type LightboxItem } from '@/components/photo-lightbox'
import { toast } from 'sonner'
import { ApplicationStatusBadge, NotChosenBadge, JobStatusBadge, NegotiableBadge, PaymentPill, UrgencyBadge, VerifiedBadge } from '@/components/badges'
import { ContactBar, NO_CONTACT } from '@/components/contact-bar'
import { APPLY_TO_GIG_TUTORIAL_STEPS, FeatureTutorialModal, hasSeenTutorial } from '@/components/feature-tutorial-modal'
import { OwnerPrompt } from '@/components/owner-prompt'
import { PitchSheet } from '@/components/pitch-sheet'
import { ReportListingButton } from '@/components/listing-report-button'
import { RatingInline } from '@/components/rating'
import { loginHref } from '@/components/require-auth'
import { UserAvatar } from '@/components/user-avatar'
import { IdCheckNote } from '@/components/id-check-note'
import { useFinishedJobs } from '@/hooks/use-finished-jobs'
import { useJob, useJobApplications, useMyApplications, useMyIdCheck, useRefreshAll, useServiceProvider, useMyJobReview } from '@/hooks/use-api'
import { useAuth } from '@/lib/auth'
import { gigCover } from '@/lib/card-color'
import { CATEGORY_LABELS, COMPENSATION_TYPE_LABELS, livesIn, formatPay, formatSchedule, timeAgo } from '@/lib/format'
import { gigPlace } from '@/lib/geo'
import { WorkDirections } from '@/components/location/work-directions'
import { RouteMap } from '@/components/location/route-map'
import { SaveButton, ShareButton } from '@/components/listing-actions'
import { awaitingArrival, bookingLine, isDirectBooking, needsHiringFee, notChosen, shownStatus } from '@/lib/service-booking'
import { LowBalanceNote } from '@/components/low-balance-note'
import { MarkDoneButton, NotFinishedButton } from '@/components/work-done'
import { OfferNegotiationPanel, isNegotiating } from '@/components/offer-negotiation'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'
import type { JobStatus } from '@/types'
import { useJobDocumentTitle } from '@/hooks/use-document-title'
import { useGoBack } from '@/hooks/use-go-back'
import { GigCoinBadge } from '@/components/GigCoinBadge'
import { RatingModal } from '@/components/rating-modal'
import type { UserSummaryDTO } from '@/types'
import { BrandLoader } from '@/components/brand-loader'
import { answered } from '@/lib/answered'
import { BusyIcon } from '@/components/done'

export function JobDetailsPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const jobId = Number(id)
  const { open: openPostJob } = usePostJobModal()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data: job, isLoading, error } = useJob(jobId)
  const { data: myApps } = useMyApplications()
  const { data: targetProvider } = useServiceProvider(job?.targetProviderId ?? null)
  const refreshAll = useRefreshAll()
  const isAdmin = user?.role === 'ADMIN'
  const [pitchOpen, setPitchOpen] = useState(false)
  const [showApplyTutorial, setShowApplyTutorial] = useState(false)
  const pendingPitchAfterTutorial = useRef(false)
  const [lightbox, setLightbox] = useState<number | null>(null)
  const [responding, setResponding] = useState<'accept' | 'decline' | null>(null)
  const [ratingOpen, setRatingOpen] = useState(params.get('rate') === '1') // from the "completed" pop-up on a list
  const { data: myReview } = useMyJobReview(job?.status === 'COMPLETED' ? job.id : undefined)
  const hasRatedByMe = !!myReview
  const { data: jobApps } = useJobApplications(jobId, job != null && job.status !== 'OPEN' && job.poster.id === user?.id)
  const rateHere = () => setRatingOpen(true)
  useFinishedJobs('client', job && job.poster.id === user?.id ? [job] : [], rateHere)
  useFinishedJobs('gigster', job && myApps?.content.some((a) => a.jobId === job.id && a.status === 'ACCEPTED') ? [job] : [], rateHere)

  useJobDocumentTitle(job?.title ?? null, isLoading)
  const goBack = useGoBack('/explore')

  async function respondToInvitation(applicationId: number, accept: boolean) {
    if (isAdmin) {
      navigate('/admin', { replace: true })
      return
    }

    setResponding(accept ? 'accept' : 'decline')
    try {
      await answered(await api.applications.respondToInvitation(applicationId, accept), accept)
      await refreshAll()
    } catch (e) {
      toast.error(accept ? t('Could not accept invitation') : t('Could not decline invitation'), {
        description: e instanceof Error ? e.message : t('Please try again.'),
      })
    } finally {
      setResponding(null)
    }
  }

  const closeLightbox = useCallback(() => setLightbox(null), [])

  function handleApply() {
    if (isAdmin) {
      navigate('/admin', { replace: true })
      return
    }

    if (hasSeenTutorial('apply-to-gig')) {
      setPitchOpen(true)
      return
    }

    pendingPitchAfterTutorial.current = true
    setShowApplyTutorial(true)
  }

  function handleApplyTutorialDismiss() {
    if (!pendingPitchAfterTutorial.current) return
    pendingPitchAfterTutorial.current = false
    setShowApplyTutorial(false)
    setPitchOpen(true)
  }

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center" role="status">
        <BrandLoader />
        <span className="sr-only">{t('Loading gig')}</span>
      </div>
    )
  }

  if (error || !job) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
        <p className="text-lg font-bold">{t('Gig not found')}</p>
        <p className="text-sm text-muted-foreground">{t('It may have been removed or filled already.')}</p>
        <Link to="/explore" className={buttonVariants({ variant: 'outline' })}>
          {t('Back to Home')}
        </Link>
      </div>
    )
  }

  const cover = gigCover(job)
  const isOwner = user?.id === job.poster.id
  const isDirectService = job.sourceType === 'SERVICE' && job.visibility === 'DIRECT'
  const myApplication = isAdmin ? undefined : myApps?.content.find(
    (a) => a.jobId === job.id && a.status !== 'CANCELLED'
  )
  const isBooking = isDirectBooking(job)
  const answering = job.status === 'OPEN' && (myApplication?.status === 'INVITED' || myApplication?.status === 'OFFERED')
  const pricing = job.status === 'OPEN' && myApplication != null && isNegotiating(myApplication) && myApplication.status !== 'REJECTED'
  const isProviderView = !isOwner && myApplication?.status === 'ACCEPTED'
  const platformFee = job.platformFee ?? 0
  const platformFeePercent = job.platformFeePercent ?? 10
  const clientTotal = job.clientTotal ?? job.amount + platformFee

  // The client rates the hired person; the hired person rates the client.
  const counterparty: UserSummaryDTO | undefined = isOwner ? jobApps?.content.find((a) => a.status === 'ACCEPTED')?.applicant : job.poster
  const canComplete = isOwner && counterparty != null && job.status === 'IN_PROGRESS' && job.arrivedAt != null

  return (
    <>
      <header className="sticky top-0 z-30 flex h-[calc(4rem+env(safe-area-inset-top))] shrink-0 items-center justify-between gap-2 pt-[env(safe-area-inset-top)] border-b border-border/80 bg-background px-4">
        <div className="flex min-w-0 items-center gap-2">
          <Button variant="ghost" size="icon-lg" onClick={goBack} aria-label={t('Back')}>
            <ArrowLeft aria-hidden="true" />
            <span className="sr-only">{t('Back')}</span>
          </Button>
          <span className="truncate text-sm font-semibold">
            {CATEGORY_LABELS[job.category]}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {job.status === 'OPEN' && !isBooking ? <span className="flex"><SaveButton kind="GIG" id={job.id} name={job.title} ownerId={job.poster.id} /><ShareButton path={`/jobs/${job.id}`} name={job.title} /></span> : null}
          <GigCoinBadge />
          {user && !isAdmin && !isOwner ? (
            <FeatureTutorialModal
              tutorialId="apply-to-gig"
              title={t('Apply to Gig')}
              description={t('A quick guide to applying and tracking your pitch.')}
              steps={APPLY_TO_GIG_TUTORIAL_STEPS}
              autoShow={showApplyTutorial}
              onDismiss={handleApplyTutorialDismiss}
              triggerLabel=""
              triggerAriaLabel={t('How applying to a gig works')}
              triggerIcon={HelpCircle}
              triggerClassName="size-12 rounded-full border border-border bg-card p-0 text-muted-foreground hover:bg-muted hover:text-foreground"
            />
          ) : null}
        </div>
      </header>

      <article className="flex flex-col gap-6 px-4 pt-4 pb-8">
        <section aria-labelledby="poster-heading" className="flex flex-col gap-2">
          <h2 id="poster-heading" className="text-xs font-semibold text-muted-foreground">
            {isBooking ? t('Booked by') : t('Posted by')}
          </h2>
          <Link to={`/gigsters/${job.poster.id}`} aria-label={t('View the profile of {0}', job.poster.fullName)} className="flex min-h-12 items-center gap-3 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            <UserAvatar user={job.poster} className="size-12 text-base" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{job.poster.fullName}</p>
              <p className="truncate text-xs text-muted-foreground">{livesIn(job.poster)}</p>
              <RatingInline average={job.poster.ratingAverage} count={job.poster.ratingCount} className="mt-0.5" />
            </div>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
          </Link>
          {job.poster.phoneVerified ? (
            <p className="flex flex-wrap items-center gap-1.5">
              {job.poster.idVerified ? <VerifiedBadge kind="id" /> : null}
              <VerifiedBadge />
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">{t('{0} has not verified their phone yet.', isBooking ? t('This client') : t('This poster'))}</p>
          )}
        </section>

        {cover.kind === 'none' ? null : (
          <div className="-mx-4 -mt-2">
            <GigGallery job={job} onOpen={setLightbox} />
          </div>
        )}

        <div className="flex flex-col gap-3 relative">
          {cover.kind === 'color' ? null : <h1 className="text-balance text-2xl leading-tight font-extrabold [overflow-wrap:anywhere]">{job.title}</h1>}
          <div className="flex flex-wrap items-center gap-2">
            <UrgencyBadge timing={job.timing} />
            {job.status !== 'OPEN' ? <JobStatusBadge status={job.status} /> : null}
            <span className="text-xs text-muted-foreground">{`${isBooking ? t('Booked') : t('Posted')} ${timeAgo(job.createdAt)}`}</span>
          </div>
          <OwnerPrompt job={job} />
          <div className="flex items-end justify-between gap-3 rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-4">
            <div>
              <p className="text-xs font-semibold text-[var(--accent-ink)] dark:text-[var(--accent-ink)]">
                {job.sourceType === 'MERCHANT' ? t('Runner fee offered') : isDirectService ? t('Service rate') : COMPENSATION_TYPE_LABELS[job.compensationType]}
              </p>
              <p className="text-3xl font-extrabold text-[var(--accent-ink)]">{formatPay(job.amount, job.compensationType)}</p>
              {job.isNegotiable && <NegotiableBadge className="mt-2" />}
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="text-[11px] font-medium text-[var(--accent-ink)] dark:text-[var(--accent-ink)]">{t('Paid via')}</span>
              <div className="flex gap-1">
                {job.paymentMethods.map((m) => (
                  <PaymentPill key={m} method={m} />
                ))}
              </div>
            </div>
          </div>
        </div>

        {isDirectService ? (
          <p className="w-fit rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-[var(--accent-ink)]">
            {t('Private booking for {0}', targetProvider?.name ?? t('the selected service provider'))}
          </p>
        ) : null}

        {job.sourceType === 'MERCHANT' ? (
          <section aria-labelledby="order-items-heading" className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
            <h2 id="order-items-heading" className="text-sm font-bold">{t('Order items')}</h2>
            <ul className="space-y-2 text-sm">
              {(job.orderItems ?? []).map((item) => (
                <li key={item.productId} className="flex items-start justify-between gap-3">
                  <span>{item.quantity} × {item.productName}{item.notes ? <span className="block text-xs text-muted-foreground">{item.notes}</span> : null}</span>
                  <span className="shrink-0 font-semibold">₱{(item.quantity * item.unitPrice).toFixed(2)}</span>
                </li>
              ))}
            </ul>
            <div className="space-y-1 border-t border-border pt-2 text-sm">
              <p className="flex justify-between"><span>{t('Estimated item cost')}</span><strong>₱{(job.itemSubtotal ?? 0).toFixed(2)}</strong></p>
              <p className="flex justify-between"><span>{t('Runner fee offered')}</span><strong>₱{(job.serviceFee ?? job.amount).toFixed(2)}</strong></p>
            </div>
          </section>
        ) : null}

        {isDirectService ? (
          <section aria-labelledby="service-packages-heading" className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
            <h2 id="service-packages-heading" className="text-sm font-bold">{t('Selected service packages')}</h2>
            <ul className="space-y-2 text-sm">
              {(job.orderItems ?? []).map((item) => (
                <li key={item.productId} className="flex justify-between gap-3">
                  <span>{item.productName}</span><strong className="shrink-0">₱{item.unitPrice.toFixed(2)}</strong>
                </li>
              ))}
            </ul>
            <div className="space-y-1 border-t border-border pt-2 text-sm">
              <p className="flex justify-between"><span>{t('Service rate')}</span><span>₱{job.amount.toFixed(2)}</span></p>
              {platformFee > 0 ? (
                <p className="flex justify-between"><span>{t('Service fee ({0}%)', platformFeePercent)}</span><span>₱{platformFee.toFixed(2)}</span></p>
              ) : null}
              <p className="flex justify-between font-bold"><span>{isOwner ? t('Total to pay provider') : t('The client pays you')}</span><span>₱{clientTotal.toFixed(2)}</span></p>
              {platformFee > 0 && isProviderView ? (
                <p className="text-xs text-muted-foreground">
                  {t('Service fee ({0}%) ₱{1} — deducted from your GigCoins on completion', platformFeePercent, platformFee.toFixed(2))}
                </p>
              ) : null}
            </div>
          </section>
        ) : null}

        {/* The server sends the venue only to the poster, an admin, the booked worker and the accepted applicant. */}
        {job.location ? (
          <section aria-labelledby="venue-heading" className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4">
            <h2 id="venue-heading" className="text-sm font-bold">{t('Where the work happens')}</h2>
            <RouteMap pickup={job.location} />
            {isOwner ? null : <WorkDirections job={job} />}
          </section>
        ) : isProviderView ? <WorkDirections job={job} /> : null}

        <dl className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-card p-4">
          <InfoRow icon={CalendarDays} label={t('Schedule')} value={formatSchedule(job)} />
          {job.estimatedDuration ? <InfoRow icon={Hourglass} label={t('Est. duration')} value={job.estimatedDuration} /> : null}
          <InfoRow
            icon={MapPin}
            label={t('Location')}
            value={isOwner ? gigPlace({ hasPlace: job.hasPlace }) : gigPlace(job)}
          />
          {job.landmark ? <InfoRow icon={Landmark} label={t('Landmark')} value={job.landmark} /> : null}
          {isBooking || job.visibility === 'DIRECT' ? (
            <InfoRow icon={Users} label={t('Booking')} value={bookingLine(job, !isOwner)} />
          ) : (
            // The count also holds gigsters the poster invited, who may not have pitched yet.
            <InfoRow icon={Users} label={t('Applicants')} value={t('{0} interested', job.applicantCount)} />
          )}
        </dl>

        {/* A gig posted without details repeats its title here. */}
        {job.description.trim() !== job.title.trim() ? (
          <section aria-labelledby="desc-heading" className="flex flex-col gap-2">
            <h2 id="desc-heading" className="text-sm font-bold">
              {isBooking ? t('About the booking') : t('About the gig')}
            </h2>
            <p className="text-sm leading-relaxed whitespace-pre-line text-foreground/90">{job.description}</p>
          </section>
        ) : null}

        {myApplication ? (
          <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4" aria-label={isBooking ? t('Booking') : t('Your pitch')}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">{isBooking ? t('Booking') : t('Your pitch')}</h2>
              {notChosen(myApplication, job) ? <NotChosenBadge /> : <ApplicationStatusBadge status={shownStatus(myApplication.status, job.status)} />}
            </div>
            {isBooking
              ? <p className="text-sm">{t('{0} booked {1}.', job.poster.fullName, isDirectService ? t('your service') : t('you'))}</p>
              : <p className="text-sm text-muted-foreground italic">{`"${myApplication.pitch}"`}</p>}
            {pricing ? (
              <OfferNegotiationPanel
                app={myApplication}
                viewer="APPLICANT"
                booking={isBooking}
                fixedPrice={isBooking && !job.isNegotiable}
                budget={job.amount}
                compensationType={job.compensationType}
                onChanged={refreshAll}
              />
            ) : myApplication.quoteAmount ? (
              <p className="text-xs font-semibold text-muted-foreground">
                {`${myApplication.offerStatus === 'ACCEPTED' ? t('Agreed price') : myApplication.offerBy === 'POSTER' ? t('Client\'s price') : t('Your price')}: ${formatPay(myApplication.quoteAmount, job.compensationType)}`}
              </p>
            ) : null}
            {answering && !isBooking ? (
              <p className="rounded-lg border border-warning-border bg-warning-soft px-3 py-2 text-sm font-medium text-warning-ink">
                {myApplication.status === 'OFFERED'
                  ? t('The client offered you this gig.')
                  : t('The client invited you to apply.')}
              </p>
            ) : null}
            {contactShared(myApplication.status) ? (
              <ContactBar contact={myApplication.posterContact ?? NO_CONTACT} name={job.poster.fullName} />
            ) : job.status !== 'OPEN' || myApplication.status === 'REJECTED' ? null : (
              <p className="text-xs text-muted-foreground">
                {isBooking && answering
                  ? t('Accept to take this booking. Contact numbers and the exact place show after you accept.')
                  : myApplication.status === 'OFFERED'
                  ? t('Accept the offer to take this gig. Contact numbers and the exact place show once you both accept.')
                  : myApplication.status === 'INVITED'
                    ? t('Accept the invitation to go through the client’s screening.')
                    : myApplication.status === 'SCREENING'
                      ? t('You can message the client. Contact numbers and the exact place show once you both accept.')
                      : t('Messaging unlocks when the client screens you. Contact numbers and the exact place show once you both accept.')}
              </p>
            )}
            {answering && needsHiringFee(job) ? <LowBalanceNote price={myApplication.quoteAmount ?? job.amount} /> : null}
            {answering ? (
              <div className={cn('grid gap-2', pricing ? 'grid-cols-1' : 'grid-cols-2')}>
                <Button
                  variant="destructive"
                  className="h-11 font-bold"
                  onClick={() => respondToInvitation(myApplication.id, false)}
                  disabled={responding !== null}
                >
                  {responding === 'decline' ? <BusyIcon /> : <X className="size-4" />}
                  {t('Decline')}
                </Button>
                {pricing ? null : <Button
                  className="h-11 font-bold"
                  onClick={() => respondToInvitation(myApplication.id, true)}
                  disabled={responding !== null}
                >
                  {responding === 'accept' ? <BusyIcon /> : <CheckCircle2 aria-hidden="true" />}
                  {isBooking ? t('Accept booking') : myApplication.status === 'OFFERED' ? t('Accept Offer') : t('Accept Invitation')}
                </Button>}
              </div>
            ) : null}
            {canChat(myApplication.status) ? (
              <Link
                to={`/messages/${myApplication.id}`}
                className={cn(buttonVariants({ variant: 'outline' }), 'h-11 w-full font-bold')}
              >
                <MessageCircle aria-hidden="true" />
                {t('Message {0}', job.poster.fullName.split(' ')[0])}
              </Link>
            ) : null}
          </section>
        ) : null}
        <div className="flex flex-col gap-2 pt-1">
          {user && !isOwner && !isAdmin && !myApplication && job.status === 'OPEN' && needsHiringFee(job) ? <LowBalanceNote price={job.amount} /> : null}
          {awaitingArrival(job) && (isOwner || myApplication?.status === 'ACCEPTED') ? <CodeButton side={isOwner ? 'show' : 'enter'} kind="GIG" id={job.id} /> : null}
          {myApplication?.status === 'ACCEPTED' ? <MarkDoneButton job={job} /> : null}
          {isOwner ? <NotFinishedButton job={job} /> : null}
          {canComplete ? (
            <Button className="h-11 w-full font-bold" onClick={() => setRatingOpen(true)}>{t('Mark Completed & Rate')}</Button>
          ) : (
          <GigAction
            booking={isBooking}
            accepted={myApplication?.status === 'ACCEPTED'}
            isAdmin={isAdmin}
            isOwner={isOwner}
            isGuest={!user}
            jobOpen={job.status === 'OPEN'}
            jobStatus={job.status}
            applied={Boolean(myApplication)}
            invited={myApplication?.status === 'INVITED'}
            jobId={job.id}
            applicantCount={job.applicantCount}
            onApply={handleApply}
            onPostAgain={canPostAgain(job) ? () => { const old = postAgainFields(job); openPostJob({ ...old, category: old.category ?? undefined }) } : undefined}
            hasRatedByMe={hasRatedByMe}
            onOpenRating={() => setRatingOpen(true)}
          />
          )}
        </div>
        {!isOwner && !isAdmin ? <ReportListingButton kind="GIG" targetId={job.id} title={job.title} /> : null}
      </article>

      <PitchSheet job={job} open={pitchOpen && !isAdmin} onOpenChange={setPitchOpen} />

      {(job.status === 'COMPLETED' || canComplete) && user && counterparty && (
        (isOwner && !hasRatedByMe) || (!isOwner && myApplication && myApplication.status === 'ACCEPTED') ? (
          <RatingModal
            job={job}
            counterparty={counterparty}
            open={ratingOpen}
            onOpenChange={setRatingOpen}
            hasRatedByMe={hasRatedByMe}
            myReview={myReview ?? null}
          />
        ) : null
      )}

      <PhotoLightbox
        items={(cover.kind === 'photos' ? cover.photos : []).map<LightboxItem>((src, i) => ({ src, name: t('Gig photo {0}', i + 1), isImage: true }))}
        index={lightbox}
        onClose={closeLightbox}
        onIndexChange={setLightbox}
      />
    </>
  )
}

function GigAction({
  booking,
  accepted,
  isAdmin,
  isOwner,
  isGuest,
  jobOpen,
  jobStatus,
  applied,
  invited,
  jobId,
  applicantCount,
  onApply,
  onPostAgain,
  hasRatedByMe,
  onOpenRating,
}: {
  booking: boolean
  accepted: boolean
  isAdmin: boolean
  isOwner: boolean
  isGuest: boolean
  jobOpen: boolean
  jobStatus: JobStatus
  applied: boolean
  invited: boolean
  jobId: number
  applicantCount: number
  onApply: () => void
  /** Only on a closed regular gig. */
  onPostAgain?: () => void
  hasRatedByMe: boolean
  onOpenRating: () => void
}) {
  const big = 'h-12 w-full text-base font-bold'
  const { data: idCheck } = useMyIdCheck()
  if (isAdmin) {
    return (
      <Button className={big} onClick={onApply}>
        {t('Return to Admin')}
      </Button>
    )
  }
  if (isOwner && jobStatus === 'OPEN') {
    return (
      <>
        {!booking && applicantCount > 0 ? (
          <Link to={`/explore?tab=gigs&pill=mine&gig=${jobId}`} className={cn(buttonVariants(), big)}>
            {t('See applicants ({0})', applicantCount)}
          </Link>
        ) : null}
        <Link to={`/jobs/${jobId}/edit`} className={cn(buttonVariants({ variant: 'outline' }), big)}>
          {booking ? t('Edit booking') : t('Edit gig')}
        </Link>
      </>
    )
  }
  if (isOwner && onPostAgain) {
    return (
      <Button className={big} onClick={onPostAgain}>
        {t('Post again')}
      </Button>
    )
  }
  if (applied && jobOpen) {
    return (
      <Button disabled variant="secondary" className={big}>
        <CheckCircle2 aria-hidden="true" />
        {booking ? t('Booking received') : invited ? t('Invitation received') : t('Pitch sent')}
      </Button>
    )
  }
  if (!jobOpen) {
    if (jobStatus === 'COMPLETED' && applied) {
      return (
        <Button variant="outline" className={big} onClick={onOpenRating}>
          <CheckCircle2 aria-hidden="true" />
          {hasRatedByMe ? t('Edit Your Rating') : t('Rate this Gig')}
        </Button>
      )
    }
    return (
      <Button disabled variant="secondary" className={big}>
        <Clock aria-hidden="true" />
        {booking ? (accepted && jobStatus === 'IN_PROGRESS' ? t('You accepted this booking') : t('This booking is closed')) : accepted && jobStatus === 'IN_PROGRESS' ? t('You were hired') : t('No longer accepting pitches')}
      </Button>
    )
  }
  if (isGuest) {
    return (
      <Link to={loginHref(`/jobs/${jobId}`)} className={cn(buttonVariants(), big)}>
        {t('Log in to send a pitch')}
      </Link>
    )
  }
  if (idCheck && idCheck.status !== 'APPROVED') return <IdCheckNote />
  return (
    <Button className={big} onClick={onApply}>
      <Send aria-hidden="true" />
      {t('Apply / Send Pitch')}
    </Button>
  )
}

function InfoRow({ icon: Icon, label, value }: { icon: typeof MapPin; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-[var(--accent-ink)]">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <dt className="text-[11px] font-medium text-muted-foreground">{label}</dt>
        <dd className="text-sm font-semibold text-pretty">{value}</dd>
      </div>
    </div>
  )
}
