import { dropoffText } from '@/lib/geo'
import { t } from '@/lib/t'
import { CodeButton } from '@/components/arrival-code'
import { disputeLine } from '@/lib/arrival-code'
import { Link } from 'react-router'
import { useEffect, useState } from 'react'
import { DoorWait, StoreNotThere } from '@/components/rider/door-wait'
import { TakePickupPhoto } from '@/components/rider/pickup-photo'
import { toast } from 'sonner'
import { Button, buttonVariants } from '@/components/ui/button'
import { ContactRow, SummaryCard } from '@/components/explore/mine/booking-card-parts'
import { useMerchantOrder } from '@/hooks/use-api'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { toE164 } from '@/lib/format'
import { cn } from '@/lib/utils'
import { deliveryLabels, deliverySteps, formatPeso, isMoving, pickupReady, riderCanDrop, riderMain, stepIndex, storeReceives } from '@/lib/rider-order'
import { orderCover } from '@/lib/card-color'
import { riderNavigation } from '@/lib/navigate-links'
import { api } from '@/services/api'
import type { MerchantOrderDTO, RiderJobDTO } from '@/types'
import { BrandLoader } from '@/components/brand-loader'
import { celebrate, done } from '@/lib/done'
import { BusyButton } from '@/components/done'

/** The order a rider is holding, with the step actions for its status. */
export function RiderActiveOrder({ job, onChanged }: { job: RiderJobDTO; onChanged: () => Promise<unknown> }) {
  const { data: order } = useMerchantOrder(job.id)

  if (!order) {
    return <div className="flex justify-center py-6"><BrandLoader /></div>
  }

  const status = order.status
  const cod = order.paymentMethod === 'COD'
  const riderSteps = deliverySteps('rider', cod)
  const returning = Boolean(order.returnStartedAt)
  const statusLabel = returning ? t('Going back to the store') : riderSteps[stepIndex(riderSteps, status)]?.label ?? status.replaceAll('_', ' ').toLowerCase()
  const store = { lat: order.merchantLat, lng: order.merchantLng }
  const client = { lat: order.dropoffLat, lng: order.dropoffLng }
  const nav = riderNavigation(status, store, client, returning)
  const toClient = nav.toClient
  const labels = deliveryLabels(job, status)
  const clientName = order.clientName || t('Customer')

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card" aria-label={t('Active order')}>
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <span className="min-w-0 rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold">{statusLabel}</span>
        <span className="shrink-0 text-xs text-muted-foreground">{t('Order #{0}', order.id)}</span>
      </div>
      <SummaryCard
        href={`/orders/${order.id}`}
        cover={orderCover({ merchantImage: order.merchantImage })}
        title={order.merchantName}
        hideTitle
        label={labels.store}
        person={{ id: order.merchantId, fullName: order.merchantName, avatarUrl: order.merchantImage ?? null }}
        other={{ label: labels.client, person: { id: order.clientId, fullName: clientName, avatarUrl: order.clientAvatarUrl ?? null } }}
        price={formatPeso(order.deliveryFee)}
        negotiable={false}
        when={t('Runner fee')}
        place={dropoffText(order)}
        detail={cod ? t('COD · collect {0} from the client', formatPeso(order.totalPayable)) : t('Client pays the store online')}
      />
      <ContactRow
        name={clientName}
        phone={order.clientPhone}
        chatId={order.chatThreadId}
        to={order.riderDeliveredAt ? null : toClient ? client : store}
        toName={toClient ? clientName : order.merchantName}
        trip={{ ...nav, note: toClient ? t('Navigate to the client') : returning ? t('Navigate to the store') : t('Google Maps: you → store → client · Waze: you → store') }}
      />
      <div className="flex flex-col gap-3 border-t border-border p-4">
        <RiderSteps order={order} onChanged={onChanged} />
        <Link to={`/orders/${job.id}`} className="flex min-h-11 items-center justify-center text-sm font-semibold text-[var(--accent-ink)]">
          {t('Open the order')}
        </Link>
      </div>
    </section>
  )
}

/** Where the rider goes next, with the maps and the client's Call and Message right under it. */
export function RiderNextStop({ order, eta }: { order: MerchantOrderDTO; eta: string | null }) {
  const now = useNow(order)
  const returning = Boolean(order.returnStartedAt)
  const moving = isMoving(order)
  const nav = riderNavigation(order.status, { lat: order.merchantLat, lng: order.merchantLng }, { lat: order.dropoffLat, lng: order.dropoffLng }, returning)
  const client = order.clientPhone ? `${order.clientName} · ${order.clientPhone}` : order.clientName
  const map = cn(buttonVariants({ variant: riderMain(order, now) === 'go' ? 'default' : 'outline' }), 'h-11 font-bold')
  const contact = cn(buttonVariants({ variant: 'outline' }), 'h-11 flex-1 font-bold')
  return (
    <div className="mt-2.5 flex flex-col gap-2.5">
      <div>
        <p className="text-[13px] text-muted-foreground">{!moving ? t('Store') : nav.toClient ? t('Deliver to') : returning ? t('Bring back to') : t('Pick up from')}</p>
        <p className="font-bold">{nav.toClient ? client : order.merchantName}</p>
        {nav.toClient ? <p className="text-sm">{dropoffText(order)}</p> : null}
        {eta ? <p role="status" className="text-[13px] text-muted-foreground">{eta}</p> : null}
      </div>
      {moving ? (
        <div className="grid grid-cols-2 gap-2">
          <a href={nav.googleMaps} target="_blank" rel="noreferrer" className={map}>{t('Google Maps')}</a>
          <a href={nav.waze} target="_blank" rel="noreferrer" className={map}>{t('Waze')}</a>
        </div>
      ) : null}
      {moving && !nav.toClient && order.riderStoreChatThreadId ? <Link to={`/messages/${order.riderStoreChatThreadId}`} className={cn(contact, 'flex-none')}>{t('Message store')}</Link> : null}
      {nav.toClient ? null : <p className="text-sm">{t('Client:')}{' '}<strong>{client}</strong></p>}
      {order.clientPhone || order.chatThreadId ? (
        <div className="flex gap-2">
          {order.clientPhone ? <a href={`tel:${toE164(order.clientPhone)}`} className={contact}>{t('Call client')}</a> : null}
          {order.chatThreadId ? <Link to={`/messages/${order.chatThreadId}`} className={contact}>{t('Message client')}</Link> : null}
        </div>
      ) : null}
      {moving && !returning ? <p className="text-[13px] text-muted-foreground">{t('Keep wegotcha open so the client knows when you arrive.')}</p> : null}
    </div>
  )
}

/** The main button changes by itself when the 15-minute wait ends. */
function useNow(order: MerchantOrderDTO) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    if (!order.waitStartedAt) return
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [order.waitStartedAt])
  return now
}

/** What the rider does at this step: the money, the code, the wait at the door, or giving the order back. */
export function RiderSteps({ order, onChanged, onDropped }: { order: MerchantOrderDTO; onChanged: () => Promise<unknown>; onDropped?: () => void }) {
  const { mutate: mutateOrder } = useMerchantOrder(order.id)
  const [busy, setBusy] = useState(false)
  const [confirmDrop, setConfirmDrop] = useState(false)

  async function run(action: () => Promise<MerchantOrderDTO>, success: string, gone = false) {
    setBusy(true)
    try {
      // Show the new status at once; waiting for the next poll left the old button tappable.
      const next = await action()
      await done(success, { gone })
      if (gone && onDropped) return onDropped()
      await mutateOrder(next, { revalidate: false })
      await onChanged()
    } catch (cause) {
      toast.error(t('Could not update the order'), { description: cause instanceof Error ? cause.message : t('Please try again.') })
    } finally {
      setBusy(false)
    }
  }

  const status = order.status
  const cod = order.paymentMethod === 'COD'
  const dispute = disputeLine(order)
  const returning = Boolean(order.returnStartedAt)
  const main = riderMain(order, useNow(order))
  const doorWait = status === 'PICKED_UP' ? <DoorWait order={order} busy={busy} run={run} /> : null

  return (
    <>
      {status === 'PENDING_PAYMENT' ? (
        <div className="flex flex-col gap-2 rounded-xl bg-secondary p-3">
          <p className="text-sm font-semibold">
            {order.paymentSubmittedAt
              ? t('Client paid the store — waiting for the store to confirm')
              : t('Waiting for the client to pay the store')}
          </p>
        </div>
      ) : null}

      {status === 'READY_FOR_PICKUP' ? (
        <div className="flex flex-col gap-2">
          {cod ? (
            <p className="rounded-xl bg-secondary px-3 py-2 text-sm font-semibold">
              {t('Pay the store {0} cash before you enter the store\'s code. You collect {1} from the client and keep the {2} delivery fee.', formatPeso(storeReceives(order)), formatPeso(order.totalPayable), formatPeso(order.deliveryFee))}
            </p>
          ) : (
            <p className="rounded-xl bg-secondary px-3 py-2 text-sm font-semibold">
              {order.riderFeePaidAt
                ? t('Delivery fee received · {0}', formatPeso(order.deliveryFee))
                : t('Collect {0} from the store before you leave.', formatPeso(order.deliveryFee))}
            </p>
          )}
          <TakePickupPhoto order={order} busy={busy} run={run} />
          <CodeButton
            side="enter"
            kind="PICKUP"
            id={order.id}
            quiet={!order.pickupPhotoUrl}
            disabled={!pickupReady(order)}
            label={cod ? t('Enter the store\'s code · Paid {0}', formatPeso(storeReceives(order))) : undefined}
          />
          {!pickupReady(order) ? (
            <BusyButton
              variant="outline"
              className="h-10"
              busy={busy}
              onClick={() => void run(() => api.merchantOrders.riderFeeReport(order.id), t('Reported to admin'))}
            >
              {t('Store did not pay')}
            </BusyButton>
          ) : null}
        </div>
      ) : null}

      {main === 'code' ? null : doorWait}
      {returning ? <p className="text-sm">{t('If the client comes now, you can still give them the order.')}</p> : null}
      {status === 'PICKED_UP' ? <CodeButton side="enter" kind="DELIVERY" id={order.id} quiet={main !== 'code'} onAccepted={() => celebrate(t('Delivery complete!'), { description: t('You earned {0} for this delivery.', formatPeso(order.deliveryFee)) })} label={cod ? t('Collect {0}, then enter the client\'s code', formatPeso(order.totalPayable)) : undefined} /> : null}
      {dispute ? <p role="status" className="rounded-xl bg-secondary px-3 py-2 text-sm">{dispute}</p> : status === 'READY_FOR_PICKUP' ? (
        <StoreNotThere order={order} />
      ) : null}
      {main === 'code' ? doorWait : null}
      {riderCanDrop(order) ? (
        <Button variant="destructive" className="h-11" disabled={busy} onClick={() => setConfirmDrop(true)}>
          {status === 'PENDING_PAYMENT' ? t('Drop order') : t('I can\'t deliver this')}
        </Button>
      ) : null}

      <ConfirmDialog
        open={confirmDrop}
        onOpenChange={setConfirmDrop}
        title={t('Drop this order?')}
        description={status === 'PENDING_PAYMENT' ? t('The client has not paid yet. The order goes back to other riders.') : t('Only do this if you really can\'t go. We look for another rider for this order.')}
        cancelLabel={t('Keep order')}
        confirmLabel={t('Drop order')}
        intent="destructive"
        loading={busy}
        onConfirm={async () => {
          setConfirmDrop(false)
          await run(() => api.merchantOrders.drop(order.id), t('Order dropped'), true)
        }}
      />
    </>
  )
}
