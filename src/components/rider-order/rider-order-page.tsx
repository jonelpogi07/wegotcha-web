import { dropoffText } from '@/lib/geo'
import { t } from '@/lib/t'
import { PickupPhoto } from '@/components/rider/pickup-photo'
import { PhotoField } from '@/components/photo-field'
import { MAX_REVIEW_PHOTOS, uploadReviewPhoto } from '@/lib/upload'
import { CodeButton, NotThereButton } from '@/components/arrival-code'
import { disputeLine } from '@/lib/arrival-code'
import { useEffect, useLayoutEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, MessageCircle, Star } from 'lucide-react'
import { toast } from 'sonner'
import { Button, buttonVariants } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { ReasonDialog } from '@/components/reason-dialog'
import { Countdown } from '@/components/explore/mine/store-orders'
import { OrderStepTracker } from '@/components/rider-order/order-step-tracker'
import { PayStoreSheet } from '@/components/rider-order/pay-store-sheet'
import { RiderLiveMap } from '@/components/rider-order/rider-live-map'
import { RiderNextStop, RiderSteps } from '@/components/rider/rider-active-order'
import { RatingInline, StarInput } from '@/components/rating'
import { useGoBack } from '@/hooks/use-go-back'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useMerchantOrder, useMyPartnerRider, useOrderRoute, useRefreshAll } from '@/hooks/use-api'
import { useAuth } from '@/lib/auth'
import { TARGET_REPORT_REASONS, TARGET_REPORT_REASON_LABELS, type TargetReportReason } from '@/lib/legal'
import { deliverySteps, etaLabel, formatPeso, isClosedOrder, isMoving, secondsLeft, storeReceives, type OrderViewer } from '@/lib/rider-order'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'
import { BrandLoader } from '@/components/brand-loader'
import { celebrate, done, justFinished } from '@/lib/done'
import { waitingStore } from '@/lib/waiting-store'
import { BusyIcon } from '@/components/done'

/** Status headline for the client. */
const CLIENT_STATUS_COPY: Record<string, string> = {
  PENDING_MERCHANT: t('Waiting for the store'),
  SEARCHING_RIDER: t('Looking for a rider'),
  PENDING_PAYMENT: t('Pay the store'),
  PREPARING: t('Preparing your order'),
  READY_FOR_PICKUP: t('Ready for rider pickup'),
  PICKED_UP: t('Rider is on the way'),
  DELIVERED: t('Delivered'),
  REJECTED_BY_MERCHANT: t('The store declined your order'),
  CANCELLED: t('Order cancelled'),
  EXPIRED: t('Order expired'),
}

/** The same states seen by the store. */
const STORE_STATUS_COPY: Record<string, string> = {
  PENDING_MERCHANT: t('Waiting for your reply'),
  SEARCHING_RIDER: t('Finding a rider'),
  PENDING_PAYMENT: t('Waiting for the client to pay you'),
  PREPARING: t('Prepare the order'),
  READY_FOR_PICKUP: t('Ready for rider pickup'),
  PICKED_UP: t('Rider picked up the order'),
  DELIVERED: t('Delivered'),
  REJECTED_BY_MERCHANT: t('You declined the order'),
  CANCELLED: t('Order cancelled'),
  EXPIRED: t('Order expired'),
}

/** The same states seen by the rider holding the order. */
const RIDER_STATUS_COPY: Record<string, string> = {
  PENDING_MERCHANT: t('Waiting for the store to confirm'),
  SEARCHING_RIDER: t('Looking for a rider'),
  PENDING_PAYMENT: t('Waiting for the client to pay the store'),
  PREPARING: t('Store is preparing the order'),
  READY_FOR_PICKUP: t('Ready for rider pickup'),
  PICKED_UP: t('On the way to the client'),
  DELIVERED: t('Delivered'),
  REJECTED_BY_MERCHANT: t('The store declined the order'),
  CANCELLED: t('Order cancelled'),
  EXPIRED: t('Order expired'),
}

const STATUS_COPY_BY_VIEWER: Record<OrderViewer, Record<string, string>> = {
  client: CLIENT_STATUS_COPY,
  store: STORE_STATUS_COPY,
  rider: RIDER_STATUS_COPY,
}

/** Client order page: tracker, payment, map, chat, report, rating. */
export function RiderOrderPage({ title, backPath }: { title: string; backPath: string }) {
  const { id } = useParams()
  const orderId = Number(id)
  const goBack = useGoBack(backPath)
  const { user } = useAuth()
  const { data: order, isLoading, error, mutate } = useMerchantOrder(orderId)
  const { data: route } = useOrderRoute(orderId, order != null && isMoving(order))
  const { data: myRider } = useMyPartnerRider()
  // The app shell keeps the previous page's scroll; open each order at its top.
  useLayoutEffect(() => {
    document.querySelector('main')?.scrollTo({ top: 0 })
    window.scrollTo({ top: 0 })
  }, [orderId])
  const refreshAll = useRefreshAll()
  const [paying, setPaying] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [stopping, setStopping] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reason, setReason] = useState<TargetReportReason | null>(null)
  const [note, setNote] = useState('')
  const [reporting, setReporting] = useState(false)
  const [ratingOpen, setRatingOpen] = useState<'store' | 'rider' | null>(null)
  const [stars, setStars] = useState(0)
  const [comment, setComment] = useState('')
  const [photos, setPhotos] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const [rating, setRating] = useState(false)
  const [rated, setRated] = useState({ store: false, rider: false })

  useDocumentTitle(order ? t('Order from {0}', order.merchantName) : title)

  // The rider finishes it from their own phone, so the client's page says it by itself.
  const mine = order != null && user?.id === order.clientId
  useEffect(() => {
    if (!mine || !order) return
    const state = order.status === 'DELIVERED' ? 'finished' : isClosedOrder(order.status) ? 'over' : 'waiting'
    if (!justFinished(waitingStore, `order:${order.id}`, state)) return
    void celebrate(t('Your order was delivered!'), {
      description: t('Your order from {0} is complete.', order.merchantName),
      action: order.storeRated ? undefined : { label: t('Rate your order'), onPress: () => openRating('store') },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mine, order?.id, order?.status])

  async function cancelOrder() {
    setCancelling(true)
    try {
      await api.merchantOrders.cancel(orderId)
      await done(t('Order cancelled'), { gone: true })
      setConfirmCancel(false)
      await mutate()
      await refreshAll()
    } catch (cause) {
      toast.error(t('Could not cancel'), { description: cause instanceof Error ? cause.message : t('Please try again.') })
    } finally {
      setCancelling(false)
    }
  }

  async function stopAsAdmin(why: string) {
    setCancelling(true)
    try {
      await api.merchantOrders.adminCancel(orderId, why)
      await done(t('Order cancelled'), { gone: true })
      setStopping(false)
      await mutate()
      await refreshAll()
    } catch (cause) {
      toast.error(t('Could not cancel'), { description: cause instanceof Error ? cause.message : t('Please try again.') })
    } finally {
      setCancelling(false)
    }
  }

  async function reportRider() {
    if (!reason) return
    setReporting(true)
    try {
      const request = { reason, note: note.trim() || undefined }
      await api.merchantOrders.report(orderId, request)
      await done(t('Report sent to admin'))
      setReportOpen(false)
      setReason(null)
      setNote('')
    } catch (cause) {
      toast.error(t('Could not send report'), { description: cause instanceof Error ? cause.message : t('Please try again.') })
    } finally {
      setReporting(false)
    }
  }

  function openRating(who: 'store' | 'rider') {
    setStars(0)
    setComment('')
    setPhotos([])
    setRatingOpen(who)
  }

  async function submitRating() {
    if (stars < 1) {
      toast.error(t('Pick a star rating first'))
      return
    }
    setRating(true)
    try {
      const request = { rating: stars, comment: comment.trim(), photos }
      await (ratingOpen === 'store' ? api.merchantOrders.rateStore(orderId, request) : api.merchantOrders.rate(orderId, request))
      await done(t('Thanks for rating {0}', ratingOpen === 'store' ? t('the store') : t('your rider')))
      setRated((current) => ({ ...current, [ratingOpen ?? 'rider']: true }))
      setRatingOpen(null)
      await refreshAll()
    } catch (cause) {
      if (cause instanceof Error && cause.message.includes('already rated')) setRated((current) => ({ ...current, [ratingOpen ?? 'rider']: true }))
      toast.error(t('Could not send your rating'), { description: cause instanceof Error ? cause.message : t('Please try again.') })
    } finally {
      setRating(false)
    }
  }

  const isRiderView = Boolean(order?.rider && myRider && order.rider.id === myRider.id && user?.id !== order.clientId)

  const header = (
    <header className="sticky top-0 z-30 flex h-[calc(4rem+env(safe-area-inset-top))] items-center gap-2 pt-[env(safe-area-inset-top)] border-b border-border bg-background/95 px-4 backdrop-blur">
      <Button variant="ghost" size="sm" onClick={goBack} aria-label={t('Back')}><ArrowLeft className="size-4" /></Button>
      <h1 className="min-w-0 truncate text-lg font-extrabold">{isRiderView ? t('Delivery') : title}</h1>
      {Number.isFinite(orderId) ? <span className="ml-auto shrink-0 text-xs font-bold text-muted-foreground">{t('Order #{0}', orderId)}</span> : null}
    </header>
  )

  if (isLoading) return <div>{header}<div className="flex justify-center py-12"><BrandLoader /></div></div>
  if (error || !order) {
    return (
      <div>
        {header}
        <div className="p-6 text-center">
          <p className="font-semibold">{t('Order not found')}</p>
          <Button className="mt-3" onClick={goBack}>{t('Go back')}</Button>
        </div>
      </div>
    )
  }

  const isClient = user?.id === order.clientId
  const viewer: OrderViewer = isClient ? 'client' : isRiderView ? 'rider' : 'store'
  const statusCopy = STATUS_COPY_BY_VIEWER[viewer]
  const cod = order.paymentMethod === 'COD'
  const steps = deliverySteps(viewer, cod)
  const closed = isClosedOrder(order.status)
  // The rider drives with Google Maps or Waze; the map is for the people waiting.
  const showMap = isMoving(order) && !isRiderView
  const dispute = disputeLine(order)
  const eta = order.waitStartedAt ? null : etaLabel(isClient ? 'client' : 'store', order.status, route?.etaMinutes)
  const canCancel = (order.status === 'SEARCHING_RIDER' && !order.resumeStatus)
    || (order.status === 'PENDING_PAYMENT' && !order.paymentSubmittedAt)
    || order.status === 'PENDING_MERCHANT'
  const awaitingProof = order.status === 'PENDING_PAYMENT' && !order.paymentSubmittedAt && order.notReceivedCount > 0
  const paymentLeft = secondsLeft(order.paymentDeadline, new Date())
  const pickup = { lat: order.merchantLat, lng: order.merchantLng, label: order.merchantName }

  return (
    <div className="bg-background">
      {header}
      <main className="mx-auto w-full max-w-2xl space-y-4 p-4 pb-10">
        <section className={cn('rounded-2xl border p-4', closed ? 'border-destructive/30 bg-destructive/5' : 'border-primary/30 bg-primary/5')} aria-live="polite">
          {isRiderView ? null : <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {order.merchantName}
          </p>}
          <p className="text-xl font-extrabold">{order.returnedAt ? t('Order returned to the store') : order.returnStartedAt && !closed ? t('Going back to the store') : order.waitStartedAt && !closed && isClient ? t('Your rider is here') : statusCopy[order.status] ?? order.status}</p>
          {isClient && order.waitStartedAt && !order.returnStartedAt && !closed ? (
            <>
              <p className="mt-1 text-sm">{t('Please meet your rider now, or the order goes back to the store.')}</p>
              <Countdown deadline={order.waitEndsAt ?? null} label={t('Meet them within')} ended={t('The rider can bring the order back now.')} />
            </>
          ) : null}
          {isClient && order.returnStartedAt && !closed ? (
            <p className="mt-1 text-sm">{cod ? t('Nobody met the rider for 15 minutes.') : t('Nobody met the rider for 15 minutes. Your payment is not returned.')}</p>
          ) : null}
          {order.status === 'PENDING_MERCHANT' && isClient ? <Countdown deadline={order.merchantDeadline} label={t('The store replies within')} /> : null}
          {order.status === 'SEARCHING_RIDER' && isClient ? <p className="mt-1 text-sm text-muted-foreground">{order.resumeStatus ? t('Your first rider could not go on, so we are finding a new one. The store keeps your order.') : t('Nearby riders see your order now.')}</p> : null}
          {order.status === 'PENDING_PAYMENT' ? (
            <p className="mt-1 text-sm text-muted-foreground">
              {viewer === 'client'
                ? (order.paymentSubmittedAt ? t('Your proof is with the store.') : t('Pay the store within {0} min, or your order is cancelled.', Math.floor(paymentLeft / 60)))
                : viewer === 'store'
                  ? (order.paymentSubmittedAt ? t('The client says they paid you. Check your GCash and confirm.') : t('Waiting for the client to pay you. {0} min left.', Math.floor(paymentLeft / 60)))
                  : (order.paymentSubmittedAt ? t('Client sent proof — waiting for the store to confirm.') : t('Waiting for the client to pay the store.'))}
            </p>
          ) : null}
          {(order.status === 'REJECTED_BY_MERCHANT' || order.status === 'CANCELLED') && order.declineReason ? <p className="mt-2 text-sm">{order.declineReason}</p> : null}
          {isRiderView ? <RiderNextStop order={order} eta={eta} /> : null}
        </section>

        {isRiderView ? (
          <div className="flex flex-col gap-3">
            <RiderSteps order={order} onChanged={refreshAll} onDropped={() => { goBack(); void refreshAll() }} />
          </div>
        ) : null}

        {dispute && !isRiderView ? <p role="alert" className="rounded-xl bg-secondary px-3 py-2 text-sm font-medium">{dispute}</p> : null}
        {isClient && order.status === 'PICKED_UP' ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm">{order.returnStartedAt ? t('If you still meet the rider, show them your code.') : t('When the rider hands you the order, show them your code.')}</p>
            <CodeButton side="show" kind="DELIVERY" id={order.id} />
            {order.flagReason === 'CLIENT_NOT_RECEIVED' || order.waitStartedAt ? null : <NotThereButton label={t('It did not arrive')} who={t('rider')} onReport={() => api.merchantOrders.notDelivered(orderId)} />}
          </div>
        ) : null}

        {isClient && order.status === 'DELIVERED' ? (
          <div className="flex flex-col gap-2">
            {order.status === 'DELIVERED' && !rated.store && !order.storeRated ? (
              <Button variant="outline" className="h-11 font-semibold" onClick={() => openRating('store')}>
                <Star aria-hidden="true" />
                {t('Rate the store')}
              </Button>
            ) : null}
            {order.status === 'DELIVERED' && order.rider && !rated.rider && !order.riderRated ? (
              <Button variant="outline" className="h-11 font-semibold" onClick={() => openRating('rider')}>
                <Star aria-hidden="true" />
                {t('Rate your rider')}
              </Button>
            ) : null}
          </div>
        ) : null}

        {!closed && !order.returnStartedAt ? (
          <section className="rounded-2xl border border-border bg-card p-4">
            <OrderStepTracker steps={steps} status={order.status} />
          </section>
        ) : null}

        {awaitingProof ? (
          <p role="status" className="rounded-xl border border-warning-border bg-warning-soft px-3 py-2 text-sm font-medium text-warning-ink">
            {t('The store did not receive your payment. Send proof once more.')}
          </p>
        ) : null}

        {isClient && order.status === 'PENDING_PAYMENT' && !cod && !order.paymentSubmittedAt ? (
          <Button className="h-11 w-full font-bold" onClick={() => setPaying(true)}>
            {t('Pay the store')}
          </Button>
        ) : null}

        {showMap && order.rider ? (
          <RiderLiveMap pickup={pickup} dropoff={{ lat: order.dropoffLat, lng: order.dropoffLng, label: order.dropoffLabel }} rider={order.riderLocation} route={route} />
        ) : null}

        {showMap && eta ? (
          <p className="text-sm font-semibold" role="status">{eta}</p>
        ) : null}

        <section className="rounded-2xl bg-secondary p-4" aria-label={t('Order details')}>
          <ul className="space-y-1 text-sm">
            {order.items.map((item) => (
              <li key={item.productId} className="flex justify-between gap-2">
                <span>{item.quantity} × {item.productName}</span>
                <span>{formatPeso(item.quantity * item.unitPrice)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 space-y-1 border-t border-border pt-2 text-sm">
            <p className="flex justify-between">
              <span>{t('Item subtotal')}</span>
              <span>{formatPeso(order.itemSubtotal)}</span>
            </p>
            {order.serviceFee > 0 ? (
              <p className="flex justify-between">
                <span>{t('Service fee ({0}%)', order.feePercent ?? 10)}</span>
                <span>{formatPeso(order.serviceFee)}</span>
              </p>
            ) : null}
            <p className="flex justify-between">
              <span>{isRiderView ? t('Runner fee') : t('Delivery fee')}{order.distanceEstimated ? ' ' + t('(estimated)') : ''}</span>
              <span>{formatPeso(order.deliveryFee)}</span>
            </p>
            <p className="flex justify-between font-bold">
              <span>{cod ? (isRiderView ? t('Collect from the client') : isClient ? t('Pay at the door') : t('The client pays the rider')) : isRiderView ? t('Collect the delivery fee from the store') : t('Total payable to the store')}</span>
              <span>{formatPeso(cod || !isRiderView ? order.totalPayable : order.deliveryFee)}</span>
            </p>
            {cod && !isClient && !closed ? (
              <p className="flex justify-between font-bold">
                <span>{isRiderView ? t('Pay the store at pickup') : t('The rider pays you at pickup')}</span>
                <span>{formatPeso(storeReceives(order))}</span>
              </p>
            ) : null}
            <p className="flex justify-between text-xs text-muted-foreground">
              <span>{cod ? t('Cash on delivery') : isRiderView ? t('The store keeps the item money') : t('GCash to the store')}</span>
              {order.referenceNumber ? <span>{t('GCash ref no. {0}', order.referenceNumber)}</span> : null}
            </p>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            {t('Deliver to {0} · {1} km from the store', dropoffText(order), order.distanceKm.toFixed(1))}
          </p>
          {isRiderView ? null : <div className="mt-3 empty:hidden"><PickupPhoto url={order.pickupPhotoUrl} /></div>}
          {isRiderView ? null : order.rider ? (
            <p className="mt-2 text-sm">
              {t('Rider:')}{' '}<strong>{order.rider.name}</strong>
              {order.rider.ratingCount ? <>{' '}<RatingInline average={order.rider.ratingAverage ?? 0} count={order.rider.ratingCount} /></> : null}
              {order.rider.plateNumber ? <span className="text-muted-foreground">{' '}{t('· Plate {0}', order.rider.plateNumber)}</span> : null}
              {order.rider.idVerified ? <span className="font-semibold text-success-ink">{' '}{t('· ID verified')}</span> : null}
            </p>
          ) : null}
        </section>

        {user?.role === 'ADMIN' && !closed && order.status !== 'DELIVERED' ? (
          <Button variant="destructive" className="h-11 w-full font-semibold" onClick={() => setStopping(true)}>{t('Cancel order')}</Button>
        ) : null}

        {!isRiderView && order.riderStoreChatThreadId ? (
          <Link to={`/messages/${order.riderStoreChatThreadId}`} className={cn(buttonVariants({ variant: 'outline' }), 'h-11 w-full font-bold')}>
            <MessageCircle aria-hidden="true" />
            {t('Message rider')}
          </Link>
        ) : null}

        {isClient ? (
          <div className="flex flex-col gap-2">
            {order.status === 'DELIVERED' || closed ? (
              <Link to={`/merchants/${order.merchantId}?again=${order.id}`} className={cn(buttonVariants({ variant: 'outline' }), 'h-11 font-bold')}>{t('Order again')}</Link>
            ) : null}
            {order.storeChatThreadId ? (
              <Link to={`/messages/${order.storeChatThreadId}`} className={cn(buttonVariants({ variant: 'outline' }), 'h-11 font-bold')}>
                <MessageCircle aria-hidden="true" />
                {t('Message the store')}
              </Link>
            ) : null}
            {order.chatThreadId ? (
              <Link to={`/messages/${order.chatThreadId}`} className={cn(buttonVariants({ variant: 'outline' }), 'h-11 font-bold')}>
                <MessageCircle aria-hidden="true" />
                {t('Message your rider')}
              </Link>
            ) : null}
            {order.canReportRider && order.rider ? (
              <Button variant="destructive" className="h-11 font-semibold" onClick={() => setReportOpen(true)}>
                {t('Report rider')}
              </Button>
            ) : null}
            {canCancel ? (
              <Button variant="destructive" className="h-11 font-semibold" onClick={() => setConfirmCancel(true)} disabled={cancelling}>
                {t('Cancel order')}
              </Button>
            ) : null}
          </div>
        ) : null}
      </main>

      {paying ? <PayStoreSheet order={order} onClose={() => setPaying(false)} onPaid={() => void mutate()} /> : null}

      <ConfirmDialog
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        title={t('Cancel this order?')}
        description={t('You have not paid anyone yet, so nothing is charged.')}
        cancelLabel={t('Keep order')}
        confirmLabel={t('Cancel order')}
        intent="destructive"
        loading={cancelling}
        onConfirm={cancelOrder}
      />

      <ReasonDialog
        open={stopping}
        title={t('Cancel this order?')}
        description={t('The client, the store and the rider will be told, with your reason. This cannot be undone.')}
        confirmLabel={t('Cancel order')}
        busy={cancelling}
        onClose={() => setStopping(false)}
        onConfirm={(why) => void stopAsAdmin(why)}
      />

      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{t('Report {0}', order.rider?.name ?? t('your rider'))}</DialogTitle>
            <DialogDescription>{t('Tell admin what went wrong. They can suspend the rider.')}</DialogDescription>
          </DialogHeader>
          <div role="radiogroup" aria-label={t('Reason')} className="flex flex-col gap-2">
            {TARGET_REPORT_REASONS.map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={reason === value}
                onClick={() => setReason(value)}
                className={cn(
                  'rounded-xl border px-3 py-2 text-left text-sm font-semibold transition-colors',
                  reason === value
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                    : 'border-border bg-card hover:bg-secondary',
                )}
              >
                {TARGET_REPORT_REASON_LABELS[value]}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="order-report-note">{t('What happened? (optional)')}</Label>
            <Textarea id="order-report-note" value={note} onChange={(event) => setNote(event.target.value)} maxLength={300} className="min-h-20" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReportOpen(false)}>{t('Cancel')}</Button>
            <Button onClick={() => void reportRider()} disabled={!reason || reporting}>
              {reporting ? <BusyIcon className="size-4" /> : null}
              {t('Send report')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={ratingOpen != null} onOpenChange={(open) => !open && !uploading && setRatingOpen(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{t('Rate {0}', ratingOpen === 'store' ? order.merchantName : order.rider?.name ?? t('your rider'))}</DialogTitle>
            <DialogDescription>{t('Your rating helps other clients trust this {0}.', ratingOpen === 'store' ? t('store') : t('rider'))}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <StarInput value={stars} onChange={setStars} />
            <Textarea value={comment} onChange={(event) => setComment(event.target.value)} placeholder={t('Anything to add? (optional)')} maxLength={1000} className="min-h-20" />
            <PhotoField label={t('Photos (optional)')} photos={photos} onChange={setPhotos} max={MAX_REVIEW_PHOTOS} upload={uploadReviewPhoto} onBusy={setUploading} />
          </div>
          <DialogFooter>
            <Button variant="outline" disabled={uploading} onClick={() => setRatingOpen(null)}>{t('Cancel')}</Button>
            <Button onClick={() => void submitRating()} disabled={rating || uploading || stars < 1}>
              {rating ? <BusyIcon className="size-4" /> : null}
              {t('Send rating')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
