import { t } from '@/lib/t'
import { PhotoField } from '@/components/photo-field'
import { MAX_REVIEW_PHOTOS, uploadReviewPhoto } from '@/lib/upload'
import { ContactRow, SummaryCard } from '@/components/explore/mine/booking-card-parts'
import { GcashPaySheet } from '@/components/gcash'
import { StayNoPin, stayHasNoPin } from '@/components/location/work-directions'
﻿import { EnterCodeDialog, ShowCodeDialog } from '@/components/arrival-code'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { BedDouble } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { CounterOfferSheet } from '@/components/offer-negotiation'
import { StarInput } from '@/components/rating'
import { useMyStays } from '@/hooks/use-api'
import { whereAmI } from '@/lib/where-am-i'
import { api } from '@/services/api'
import { stayCover } from '@/lib/card-color'
import { manilaDateKey } from '@/lib/date-time'
import { formatPeso, formatStayDates, STAY_STATUS_LABELS, timeAgo } from '@/lib/format'
import { cancelNote, downpaymentNote, REFUND_RULE } from '@/lib/stay-downpayment'
import { checkInOpen, noShowOpen, STAY_MAX_ROUNDS, stayAwaitingMe } from '@/lib/stay-negotiation'
import { ASK_OWNER, ownersMoney } from '@/lib/staff'
import { cn } from '@/lib/utils'
import type { StayBookingDTO, StayStatus, WorkplaceDTO } from '@/types'
import { BrandLoader } from '@/components/brand-loader'
import { celebrate, done, justFinished } from '@/lib/done'
import { waitingStore } from '@/lib/waiting-store'
import { BusyButton } from '@/components/done'

/** Owner or guest ask that needs one confirmation before it happens. */
type AskKind = 'iwasthere' | 'hostnoshow' | 'noshow' | 'withdraw' | 'notreceived'
interface Ask {
  stay: StayBookingDTO
  kind: AskKind
}

/** Same soft badge colours the rest of Explore uses for state. */
const STATUS_STYLES: Record<StayStatus, string> = {
  PENDING: 'bg-warning-soft text-warning-ink',
  AWAITING_PAYMENT: 'bg-warning-soft text-warning-ink',
  CONFIRMED: 'bg-[var(--accent-soft)] text-[var(--accent-ink)]',
  CHECKED_IN: 'bg-success-soft text-success-ink',
  COMPLETED: 'bg-secondary text-muted-foreground',
  CANCELLED: 'bg-secondary text-muted-foreground',
  NO_SHOW: 'bg-destructive/10 text-destructive',
}

interface ActOptions { gone?: boolean; description?: string; /** Runs before the lists refresh, so the pop-up does not wait. */ close?: () => void }

interface StayCardProps {
  stay: StayBookingDTO
  ownerView: boolean
  /** Set when the caller is staff there, not the owner. */
  staff?: WorkplaceDTO
  busy: boolean
  onAct: (stay: StayBookingDTO, action: () => Promise<unknown>, message: string, options?: ActOptions) => Promise<void>
  onOwnerCancel: (stay: StayBookingDTO) => void
  onAsk: (stay: StayBookingDTO, kind: AskKind) => void
  onRate: (stay: StayBookingDTO) => void
  onCounter: (stay: StayBookingDTO) => void
  onPay: (stay: StayBookingDTO) => void
}

function StayCard({ stay, ownerView, staff, busy, onAct, onOwnerCancel, onAsk, onRate, onCounter, onPay }: StayCardProps) {
  const [codeOpen, setCodeOpen] = useState(false)
  // Manila date, matching the backend's stay-state checks.
  const today = manilaDateKey(new Date()) ?? ''
  // The owner may withdraw a confirmed stay; the guest may also take back a request nobody accepted yet, even on the day itself.
  const canCancel = staff ? false : ownerView
    ? stay.status === 'CONFIRMED' || stay.status === 'AWAITING_PAYMENT'
    : stay.status === 'PENDING' || ((stay.status === 'CONFIRMED' || stay.status === 'AWAITING_PAYMENT') && today < stay.checkIn)
  const awaitingPayment = stay.status === 'AWAITING_PAYMENT'
  const paymentSent = stay.paymentSubmittedAt != null
  const accepted = stay.downpaymentAmount > 0 ? t('Accepted. Waiting for the downpayment.') : t('Stay confirmed')
  const canPay = !staff || staff.canConfirmPayments
  const note = downpaymentNote(stay, ownerView ? 'owner' : 'guest')
  const moneyNote = !note || !staff ? note : awaitingPayment && paymentSent && !canPay
    ? t('The guest says they sent {0}, reference {1}. {2}', formatPeso(stay.downpaymentAmount), stay.paymentReference, ASK_OWNER) : ownersMoney(note)
  const nights = stay.nights === 1 ? t('1 night') : t('{0} nights', stay.nights)

  // One primary step at a time; the rest stay quiet so the next action reads first.
  const awaitingMe = stayAwaitingMe(stay, ownerView ? 'owner' : 'guest')
  const counterTotal = stay.status === 'PENDING' ? stay.counterTotal : null
  const roundsLeft = STAY_MAX_ROUNDS - stay.counterRound
  const acceptCounter = { label: t('Accept {0}', formatPeso(counterTotal ?? 0)), run: () => onAct(stay, () => api.stays.acceptCounter(stay.id, stay.counterRound), accepted) }
  const primary = stay.status === 'PENDING' ? (
    !awaitingMe ? null
      : counterTotal != null ? (staff ? null : acceptCounter)
        : { label: t('Confirm'), run: () => onAct(stay, () => api.stays.confirm(stay.id), accepted) })
    : awaitingPayment ? (ownerView
      ? paymentSent && canPay ? { label: t('Payment received'), run: () => onAct(stay, () => api.stays.downpaymentReceived(stay.id), t('Stay confirmed')) } : null
      : { label: paymentSent ? t('Send new proof') : t('Pay {0}', formatPeso(stay.downpaymentAmount)), run: () => onPay(stay) })
    : !ownerView ? (stay.status === 'CONFIRMED' && today >= stay.checkIn ? { label: t('Show check-in code'), run: () => setCodeOpen(true) } : null)
      : stay.status === 'CONFIRMED' && today >= stay.checkIn ? { label: t('Enter the guest\'s code'), run: () => setCodeOpen(true) }
        : stay.status === 'CHECKED_IN' && today >= stay.checkOut ? { label: t('Complete'), run: () => onAct(stay, () => api.stays.complete(stay.id), t('Stay completed')) }
          : null

  const quiet: { label: string; onClick: () => void; destructive?: boolean; disabled?: boolean }[] = []
  if (awaitingMe && stay.negotiable && !staff) quiet.push({ label: roundsLeft > 0 ? t('Counter') : t('No counters left'), onClick: () => onCounter(stay), disabled: roundsLeft <= 0 })
  if (ownerView && stay.status === 'PENDING') quiet.push({ label: t('Decline'), onClick: () => onOwnerCancel(stay), destructive: true })
  if (awaitingPayment && ownerView && paymentSent && canPay) quiet.push({ label: t('Not received'), onClick: () => onAsk(stay, 'notreceived') })
  if (awaitingPayment && !ownerView && paymentSent && checkInOpen(stay)) quiet.push({ label: t('The host is not here'), onClick: () => onAsk(stay, 'hostnoshow'), destructive: true })
  if (canCancel) quiet.push({
    label: !ownerView && stay.status === 'PENDING' ? t('Withdraw request') : t('Cancel stay'),
    onClick: () => ownerView ? onOwnerCancel(stay) : onAsk(stay, 'withdraw'),
    destructive: true,
  })
  if (stay.status === 'CONFIRMED' && ownerView && noShowOpen(stay)) quiet.push({ label: t('No-show'), onClick: () => onAsk(stay, 'noshow'), destructive: true })
  if (stay.status === 'CONFIRMED' && !ownerView && checkInOpen(stay)) quiet.push({ label: t('The host is not here'), onClick: () => onAsk(stay, 'hostnoshow'), destructive: true })
  if (stay.status === 'NO_SHOW' && !ownerView && !stay.noShowDisputedAt) quiet.push({ label: t('I was there'), onClick: () => onAsk(stay, 'iwasthere') })
  if (stay.status === 'COMPLETED' && !staff) quiet.push({ label: t('Rate'), onClick: () => onRate(stay) })

  const others = quiet.filter((action) => !action.destructive)
  const feeLine = (awaitingPayment || stay.status === 'CONFIRMED' || stay.status === 'CHECKED_IN' || stay.status === 'COMPLETED') && (stay.serviceFee > 0 || stay.downpaymentAmount > 0)
  const hasMore = Boolean(feeLine || stay.cancelReason || stay.noShowDisputedAt || moneyNote || stay.status === 'PENDING' || primary || quiet.length || (!ownerView && stayHasNoPin(stay)))

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between gap-2 px-4 py-3">
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${STATUS_STYLES[stay.status]}`}>
            {STAY_STATUS_LABELS[stay.status]}
          </span>
          <span className="text-xs text-muted-foreground">{timeAgo(stay.createdAt)}</span>
      </div>
      <SummaryCard
        href={`/properties/${stay.property.id}`}
        cover={stayCover(stay)}
        title={stay.roomType.name}
        label={ownerView ? t('Booked by') : t('You booked')}
        person={ownerView ? stay.guest : { id: stay.property.id, fullName: stay.property.name, avatarUrl: stay.property.thumbnailImage }}
        price={formatPeso(counterTotal ?? stay.totalPrice)}
        wasPrice={counterTotal != null ? formatPeso(stay.originalTotal) : null}
        negotiable={stay.negotiable}
        when={formatStayDates(stay.checkIn, stay.checkOut)}
        place={ownerView ? `${stay.property.name} · ${stay.property.barangay}` : stay.property.barangay}
        detail={`${t('{0} room{1} · {2} guest{3} · {4}', stay.quantity, stay.quantity === 1 ? '' : 's', stay.guests, stay.guests === 1 ? '' : 's', nights)}${ownerView && !(stay.downpaymentAmount > 0) ? ` ${t('· pay at the property')}` : ''}`}
      />
      <ContactRow
        name={ownerView ? stay.guest.fullName : stay.property.name}
        phone={ownerView ? stay.guest.phone : null}
        chatId={stay.threadId}
        to={ownerView ? null : stay.property.location}
      />

      {hasMore ? (
      <div className="flex flex-col gap-3 border-t border-border p-4">
        {ownerView ? null : <StayNoPin stay={stay} />}
        {stay.status === 'NO_SHOW' && stay.noShowDisputedAt ? <p className="text-xs text-muted-foreground">{t('The guest says they were there. Admin is checking.')}</p> : null}
        {feeLine ? (
          <div className="space-y-1 rounded-xl bg-secondary/60 px-3 py-2 text-sm">
            <p className="flex justify-between"><span>{t('Stay total')}</span><span>{formatPeso(stay.totalPrice)}</span></p>
            <p className="flex justify-between"><span>{t('Service fee ({0}%)', stay.serviceFeePercent ?? 10)}</span><span>{formatPeso(stay.serviceFee)}</span></p>
            <p className="flex justify-between font-bold"><span>{t('Total')}</span><span>{formatPeso(stay.clientTotal)}</span></p>
            {stay.downpaymentAmount > 0 ? (
              <>
                <p className="flex justify-between"><span>{stay.paymentConfirmedAt ? t('Downpayment paid') : t('Downpayment ({0}%)', stay.downpaymentPercent)}</span><span>{formatPeso(stay.downpaymentAmount)}</span></p>
                <p className="flex justify-between"><span>{t('Pay at the property')}</span><span>{formatPeso(stay.clientTotal - stay.downpaymentAmount)}</span></p>
              </>
            ) : null}
            {ownerView ? (
              <p className="text-xs text-muted-foreground">
                {t('Service fee ({0}%) {1} — deducted from {2} GigCoins on stay completion', stay.serviceFeePercent ?? 10, formatPeso(stay.serviceFee), staff ? t('the owner\'s') : t('your'))}
              </p>
            ) : null}
          </div>
        ) : null}
        {stay.cancelReason ? <p className="text-xs text-muted-foreground italic">{t('Reason: {0}', stay.cancelReason)}</p> : null}
        {moneyNote ? (
          <p className="rounded-xl bg-warning-soft px-3 py-2 text-xs font-semibold text-warning-ink">
            {moneyNote}
            {ownerView && stay.paymentProofUrl ? (
              <a href={stay.paymentProofUrl} target="_blank" rel="noreferrer" className="flex min-h-11 items-center underline">{t('See the guest\'s screenshot')}</a>
            ) : null}
          </p>
        ) : null}
        {stay.status === 'PENDING' ? (
          <p className="rounded-xl bg-warning-soft px-3 py-2 text-xs font-semibold text-warning-ink">
            {awaitingMe
              ? counterTotal != null
                ? t('{0} at {1} (was {2}). {3}', ownerView ? t('The guest countered') : t('The host countered'), formatPeso(counterTotal), formatPeso(stay.originalTotal), staff ? t('Ask the owner to answer the price.') : roundsLeft > 0 ? t('{0} counter{1} left.', roundsLeft, roundsLeft === 1 ? '' : 's') : t('No counters left.'))
                : stay.negotiable && !staff ? t('New request. Confirm, counter or decline it.') : t('New request. Confirm or decline it.')
              : ownerView
                ? t('Waiting for the guest. You countered {0} (was {1}).', formatPeso(counterTotal ?? 0), formatPeso(stay.originalTotal))
                : counterTotal != null
                  ? t('Waiting for the host. You countered {0} (was {1}).', formatPeso(counterTotal), formatPeso(stay.originalTotal))
                  : t('Waiting for the host to confirm')}
          </p>
        ) : null}

        {others.length ? (
          <div className={cn('grid gap-2', others.length > 1 ? 'grid-cols-2' : 'grid-cols-1')}>
            {others.map((action) => (
              <Button
                key={action.label}
                variant="outline"
                className="h-11 w-full px-3 text-xs font-bold"
                disabled={busy || action.disabled}
                onClick={() => action.onClick()}
              >
                {action.label}
              </Button>
            ))}
          </div>
        ) : null}

        {primary ? (
          <BusyButton className="h-11 w-full text-sm font-bold" busy={!!busy} onClick={() => void primary.run()}>
            {primary.label}
          </BusyButton>
        ) : null}
        {quiet.filter((action) => action.destructive).map((action) => (
          <Button key={action.label} variant="destructive" className="h-11 w-full font-bold" disabled={busy || action.disabled} onClick={() => action.onClick()}>
            {action.label}
          </Button>
        ))}
      </div>
      ) : null}
      {ownerView
        ? <EnterCodeDialog kind="STAY" id={stay.id} open={codeOpen} onClose={() => setCodeOpen(false)} />
        : <ShowCodeDialog kind="STAY" id={stay.id} open={codeOpen} onClose={() => setCodeOpen(false)} />}
    </article>
  )
}

/** Guest stays and the owner's incoming stays, with the actions each side may take. */
export function StaysTab({ side, staff }: { side: 'guest' | 'owner'; staff?: WorkplaceDTO }) {
  const { data: sideStays, error, mutate: mutateSide } = useMyStays({ role: side, propertyId: staff?.businessId })
  const [busyId, setBusyId] = useState<number | null>(null)
  const [cancelTarget, setCancelTarget] = useState<StayBookingDTO | null>(null)
  const [cancelReason, setCancelReason] = useState('')
  const [counterTarget, setCounterTarget] = useState<StayBookingDTO | null>(null)
  const [payTarget, setPayTarget] = useState<StayBookingDTO | null>(null)
  const [ask, setAsk] = useState<Ask | null>(null)
  const today = manilaDateKey(new Date()) ?? ''
  const [rateTarget, setRateTarget] = useState<StayBookingDTO | null>(null)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [photos, setPhotos] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)

  // The host confirms from their own phone, so the guest's list says it by itself.
  useEffect(() => {
    if (side !== 'guest') return
    for (const stay of sideStays ?? []) {
      const state = stay.status === 'PENDING' || stay.status === 'AWAITING_PAYMENT' ? 'waiting' : stay.status === 'CONFIRMED' ? 'finished' : 'over'
      if (justFinished(waitingStore, `stay:${stay.id}`, state)) void celebrate(t('Your stay is confirmed!'), { description: `${stay.property.name} · ${formatStayDates(stay.checkIn, stay.checkOut)}` })
    }
  }, [sideStays, side])

  async function refresh() {
    await mutateSide()
  }

  async function act(stay: StayBookingDTO, action: () => Promise<unknown>, message: string, { gone, description, close }: ActOptions = {}): Promise<void> {
    setBusyId(stay.id)
    try {
      await action()
      await done(message, { gone, description })
      close?.()
      await refresh()
    } catch (e) {
      toast.error(t('Could not update the stay'), { description: e instanceof Error ? e.message : t('Please try again.') })
    } finally {
      setBusyId(null)
    }
  }

  function startOwnerCancel(stay: StayBookingDTO) {
    setCancelTarget(stay)
    setCancelReason('')
  }

  function startRate(stay: StayBookingDTO) {
    setRateTarget(stay)
    setRating(0)
    setPhotos([])
    setComment('')
  }

  async function submitCancel() {
    if (!cancelTarget) return
    if (!cancelReason.trim()) {
      toast.error(t('A reason is required'))
      return
    }
    const pending = cancelTarget.status === 'PENDING'
    await act(cancelTarget, () => pending
      ? api.stays.decline(cancelTarget.id, { reason: cancelReason.trim() })
      : api.stays.cancel(cancelTarget.id, { reason: cancelReason.trim() }),
      pending ? t('Request declined') : t('Stay cancelled'),
      { gone: true, description: t('The guest was told why in your chat.'), close: () => { setCancelTarget(null); setCancelReason('') } })
  }

  async function submitAsk() {
    if (!ask) return
    const { stay, kind } = ask
    const close = () => setAsk(null)
    await (kind === 'iwasthere'
      ? act(stay, () => api.stays.disputeNoShow(stay.id), t('Sent to admin'), { description: t('Admin will contact you and the host.'), close })
      : kind === 'hostnoshow'
      ? act(stay, async () => api.stays.hostNoShow(stay.id, await whereAmI()), t('Booking ended and reported'), { gone: true, close })
      : kind === 'notreceived'
        ? act(stay, () => api.stays.downpaymentNotReceived(stay.id), t('The guest was asked to send it again'), { close })
      : kind === 'noshow'
        ? act(stay, () => api.stays.noShow(stay.id), t('Marked as no-show'), { gone: true, close })
        : act(stay, () => api.stays.cancel(stay.id), stay.status === 'PENDING' ? t('Request withdrawn') : t('Stay cancelled'), { gone: true, close }))
  }

  async function submitRating() {
    if (!rateTarget || rating === 0) return
    setBusyId(rateTarget.id)
    try {
      await api.stays.review(rateTarget.id, { rating, comment, photos })
      await done(t('Rating saved'))
      setRateTarget(null)
      setRating(0)
      setComment('')
    } catch (e) {
      toast.error(t('Could not save the rating'), { description: e instanceof Error ? e.message : t('Please try again.') })
    } finally {
      setBusyId(null)
    }
  }

  const stays = sideStays ?? []
  if (error && !sideStays) return <p role="alert" className="m-4 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{error.message}</p>
  const loading = sideStays === undefined

  if (loading) {
    return (
      <div className="flex justify-center py-12" role="status">
        <BrandLoader />
        <span className="sr-only">{t('Loading stays')}</span>
      </div>
    )
  }

  const askFirst = ask ? ask.stay.guest.fullName.split(' ')[0] : ''
  const askCopy = !ask ? null
    : ask.kind === 'iwasthere' ? {
        title: t('Were you there?'),
        description: t('This tells admin that you came to {0}. Admin will ask you and the host, so keep your photos and messages.', ask.stay.property.name),
        confirmLabel: t('Yes, I was there'),
        cancelLabel: t('Go back'),
        intent: 'default' as const,
      } : ask.kind === 'hostnoshow' ? {
        title: t('The host is not here?'),
        description: t('This ends your booking at {0} and reports it to admin. Message the host first. We check your location, so you must be at the property. This cannot be undone.', ask.stay.property.name),
        confirmLabel: t('End and report'),
        cancelLabel: t('Go back'),
        intent: 'destructive' as const,
      } : ask.kind === 'notreceived' ? {
        title: t('{0} is not in {1} GCash?', formatPeso(ask.stay.downpaymentAmount), staff ? t('the owner\'s') : t('your')),
        description: t('Look for reference {0} first. The guest gets 24 more hours to send it again.', ask.stay.paymentReference ?? ''),
        confirmLabel: t('Not received'),
        cancelLabel: t('Go back'),
        intent: 'default' as const,
      } : ask.kind === 'noshow' ? {
        title: t('Mark {0} as a no-show?', askFirst),
        description: t('This ends the booking for {0}. The guest is told, and this cannot be undone.', ask.stay.property.name),
        confirmLabel: t('Mark no-show'),
        cancelLabel: t('Keep booking'),
        intent: 'destructive' as const,
      } : {
        title: ask.stay.status === 'PENDING' ? t('Withdraw this request?') : t('Cancel this stay?'),
        description: t('{0} {1} will be told the rooms are free again. This cannot be undone.', cancelNote(ask.stay, today, 'guest'), ask.stay.property.name).trim(),
        confirmLabel: ask.stay.status === 'PENDING' ? t('Withdraw request') : t('Cancel stay'),
        cancelLabel: t('Keep it'),
        intent: 'destructive' as const,
      }

  return (
    <div className="flex flex-col gap-4 px-4 pt-4 pb-6">
      {side === 'guest' ? (
        <section aria-label={t('My stays')} className="flex flex-col gap-3">
          {stays.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-6 py-10 text-center">
              <BedDouble className="size-8 text-muted-foreground" aria-hidden="true" />
              <p className="font-semibold">{t('No stays booked yet')}</p>
              <Link to="/explore?tab=properties" className="text-sm font-semibold text-[var(--accent-ink)] underline">{t('Find a place to stay')}</Link>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {stays.map((stay) => (
                <li key={stay.id}>
                  <StayCard stay={stay} ownerView={false} busy={busyId === stay.id} onAct={act}
                    onOwnerCancel={startOwnerCancel} onAsk={(stay, kind) => setAsk({ stay, kind })} onRate={startRate}
                    onCounter={setCounterTarget} onPay={setPayTarget} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <section aria-label={t('Incoming stays')} className="flex flex-col gap-3">
          {stays.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-6 py-10 text-center">
              <BedDouble className="size-8 text-muted-foreground" aria-hidden="true" />
              <p className="font-semibold">{t('No bookings at your properties yet')}</p>
              <p className="text-sm text-muted-foreground">{t('Guest requests appear here.')}</p>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {stays.map((stay) => (
                <li key={stay.id}>
                  <StayCard stay={stay} ownerView staff={staff} busy={busyId === stay.id} onAct={act}
                    onOwnerCancel={startOwnerCancel} onAsk={(stay, kind) => setAsk({ stay, kind })} onRate={startRate}
                    onCounter={setCounterTarget} onPay={setPayTarget} />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {askCopy ? (
        <ConfirmDialog
          open={ask != null}
          onOpenChange={(open) => { if (!open) setAsk(null) }}
          title={askCopy.title}
          description={askCopy.description}
          confirmLabel={askCopy.confirmLabel}
          cancelLabel={askCopy.cancelLabel}
          intent={askCopy.intent}
          loading={busyId != null && busyId === ask?.stay.id}
          onConfirm={submitAsk}
        />
      ) : null}

      {payTarget ? (
        <GcashPaySheet
          title={payTarget.paymentSubmittedAt ? t('Send new proof') : t('Pay the downpayment')}
          account={{ name: payTarget.hostGcashAccountName, number: payTarget.hostGcashNumber, qrUrl: payTarget.hostGcashQrUrl }}
          payee={{ name: payTarget.property.name, label: t('Host GCash') }}
          noAccountText={t('The host\'s GCash is missing. Message the host to ask how to pay.')}
          initialReference={payTarget.paymentReference}
          initialProof={payTarget.paymentProofUrl}
          submitLabel={payTarget.paymentSubmittedAt ? t('Send new proof') : t('I\'ve paid the host')}
          onClose={() => setPayTarget(null)}
          onSubmit={async (payment) => {
            await api.stays.payDownpayment(payTarget.id, payment)
            await celebrate(payTarget.paymentSubmittedAt ? t('New proof sent!') : t('Downpayment sent!'), { description: t('{0} to {1}. The host will check their GCash.', formatPeso(payTarget.downpaymentAmount), payTarget.property.name) })
            void refresh().catch(() => {})
          }}
        >
          <section className="space-y-1 rounded-2xl bg-secondary p-3 text-sm" aria-label={t('Payment breakdown')}>
            <p className="flex justify-between text-base font-extrabold"><span>{t('Pay now')}</span><span>{formatPeso(payTarget.downpaymentAmount)}</span></p>
            <p className="flex justify-between"><span>{t('Pay at the property')}</span><span>{formatPeso(payTarget.clientTotal - payTarget.downpaymentAmount)}</span></p>
          </section>
          <p className="text-xs text-muted-foreground">{REFUND_RULE}</p>
        </GcashPaySheet>
      ) : null}

      {counterTarget ? (
        <CounterOfferSheet
          open
          onClose={() => setCounterTarget(null)}
          applicationId={counterTarget.id}
          offerId={null}
          budget={counterTarget.originalTotal}
          current={counterTarget.counterTotal ?? counterTarget.totalPrice}
          compensationType="FIXED"
          baseLabel={t('Original total')}
          submit={(totalPrice, note) => api.stays.counter(counterTarget.id, { totalPrice, note, counterRound: counterTarget.counterRound })}
          onSent={refresh}
        />
      ) : null}

      <Dialog open={cancelTarget != null} onOpenChange={(open) => { if (!open) setCancelTarget(null) }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{cancelTarget?.status === 'PENDING' ? t('Decline request') : t('Cancel this stay')}</DialogTitle>
            <DialogDescription>{t('{0} The guest will be told why in your chat.', cancelTarget ? cancelNote(cancelTarget, today, 'owner') : '')}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="stay-cancel-reason">{t('Reason')}</Label>
            <Textarea id="stay-cancel-reason" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} rows={3}
              placeholder={t('The room is under repair...')} />
          </div>
          <DialogFooter>
            <BusyButton variant="destructiveSolid" className="w-full" busy={busyId != null} disabled={!cancelReason.trim()} onClick={() => void submitCancel()}>
              {cancelTarget?.status === 'PENDING' ? t('Decline request') : t('Cancel the stay')}
            </BusyButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={rateTarget != null} onOpenChange={(open) => { if (!open && !uploading) setRateTarget(null) }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{t('Rate this stay')}</DialogTitle>
            <DialogDescription>{rateTarget?.property.name}</DialogDescription>
          </DialogHeader>
          <div className="flex justify-center py-2">
            <StarInput value={rating} onChange={setRating} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="stay-rating-comment">{t('Review (optional)')}</Label>
            <Textarea id="stay-rating-comment" value={comment} onChange={(e) => setComment(e.target.value)} rows={3} />
            <PhotoField label={t('Photos (optional)')} photos={photos} onChange={setPhotos} max={MAX_REVIEW_PHOTOS} upload={uploadReviewPhoto} onBusy={setUploading} />
          </div>
          <DialogFooter>
            <BusyButton className="w-full" busy={busyId != null} disabled={rating === 0 || uploading} onClick={() => void submitRating()}>{t('Save rating')}</BusyButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
