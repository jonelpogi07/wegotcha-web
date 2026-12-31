import { dropoffText } from '@/lib/geo'
import { t } from '@/lib/t'
import { CodeButton, NotThereButton } from '@/components/arrival-code'
import { disputeLine } from '@/lib/arrival-code'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ReasonDialog } from '@/components/reason-dialog'
import { OrderStepTracker } from '@/components/rider-order/order-step-tracker'
import { RiderLiveMap } from '@/components/rider-order/rider-live-map'
import { useOrderRoute, useRefreshAll, useStoreOrders } from '@/hooks/use-api'
import { ContactRow, SummaryCard } from '@/components/explore/mine/booking-card-parts'
import { orderCover, orderTitle } from '@/lib/card-color'
import { timeAgo } from '@/lib/format'
import { deliverySteps, etaLabel, formatPeso, isClosedOrder, isMoving, pickupReady, secondsLeft, storeCanCancel, storeReceives } from '@/lib/rider-order'
import { ASK_OWNER } from '@/lib/staff'
import { api } from '@/services/api'
import type { MerchantOrderDTO, MerchantOrderStatus, WorkplaceDTO } from '@/types'
import { BrandLoader } from '@/components/brand-loader'
import { done } from '@/lib/done'
import { BusyButton } from '@/components/done'

const STATUS_LABELS: Record<MerchantOrderStatus, string> = {
  PENDING_MERCHANT: t('Waiting for you'),
  SEARCHING_RIDER: t('Finding a rider'),
  PENDING_PAYMENT: t('Waiting for client payment'),
  PREPARING: t('Preparing'),
  READY_FOR_PICKUP: t('Ready for rider pickup'),
  PICKED_UP: t('Rider picked up'),
  DELIVERED: t('Delivered'),
  REJECTED_BY_MERCHANT: t('Declined'),
  CANCELLED: t('Cancelled'),
  EXPIRED: t('Expired'),
}

/** Ticks every second so the reply countdown stays honest. */
export function Countdown({ deadline, label = t('Reply within'), ended = t('The reply window has closed.') }: { deadline: string | null; label?: string; ended?: string }) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])
  const left = secondsLeft(deadline, now)
  if (!deadline) return null
  if (left <= 0) return <p className="text-xs font-semibold text-destructive">{ended}</p>
  return (
    <p className="text-xs font-semibold text-warning-ink">
      {label} {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
    </p>
  )
}

function OrderRow({ order, staff, onChanged }: { order: MerchantOrderDTO; staff?: WorkplaceDTO; onChanged: () => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  const [stopping, setStopping] = useState(false)
  const cod = order.paymentMethod === 'COD'
  const steps = deliverySteps('store', cod)
  const closed = isClosedOrder(order.status)
  const dispute = disputeLine(order)
  const rejecting = order.status === 'PENDING_MERCHANT'
  const showMap = isMoving(order)
  const { data: route } = useOrderRoute(order.id, showMap)
  const eta = order.waitStartedAt ? null : etaLabel('store', order.status, route?.etaMinutes)

  async function run(action: () => Promise<unknown>, success: string, gone = false) {
    setBusy(true)
    try {
      await action()
      await done(success, { gone })
      setStopping(false)
      await onChanged()
    } catch (cause) {
      toast.error(t('Could not update the order'), { description: cause instanceof Error ? cause.message : t('Please try again.') })
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold">{STATUS_LABELS[order.status]}</span>
        <span className="text-xs text-muted-foreground">{t('Order #{0}', order.id)} · {timeAgo(order.createdAt)}</span>
      </div>
      <SummaryCard
        href={`/orders/${order.id}`}
        cover={orderCover(order)}
        title={orderTitle(order.items)}
        label={t('Ordered by')}
        person={{ id: order.clientId, fullName: order.clientName || t('Customer'), avatarUrl: order.clientAvatarUrl ?? null }}
        price={formatPeso(closed ? order.totalPayable : storeReceives(order))}
        negotiable={false}
        when={null}
        place={t('Deliver to {0}', dropoffText(order))}
      />
      <ContactRow name={order.clientName || t('Customer')} chatId={order.storeChatThreadId} riderChatId={order.riderStoreChatThreadId} />
      <div className="space-y-2 border-t border-border p-4">
      <ul className="space-y-0.5 text-sm">
        {order.items.map((item) => (
          <li key={item.productId}>{item.quantity} × {item.productName}{item.notes ? <span className="text-xs text-muted-foreground"> · {item.notes}</span> : null}</li>
        ))}
      </ul>
      <div className="space-y-0.5 text-sm">
        <p className="flex justify-between"><span>{t('Item subtotal')}</span><span>{formatPeso(order.itemSubtotal)}</span></p>
        {order.serviceFee > 0 ? (
          <p className="flex justify-between"><span>{t('Service fee ({0}%)', order.feePercent ?? 10)}</span><span>{formatPeso(order.serviceFee)}</span></p>
        ) : null}
        <p className="flex justify-between"><span>{t('Delivery fee')}</span><span>{formatPeso(order.deliveryFee)}</span></p>
        <p className="flex justify-between font-bold"><span>{closed ? t('Order total') : cod ? t('The rider pays you at pickup') : t('You receive from the customer')}</span><span>{formatPeso(closed ? order.totalPayable : storeReceives(order))}</span></p>
        {order.serviceFee > 0 && !closed ? (
          <p className="text-xs text-muted-foreground">
            {t('Service fee ({0}%) {1} — deducted from {2} GigCoins on delivery', order.feePercent ?? 10, formatPeso(order.serviceFee), staff ? t('the owner\'s') : t('your'))}
          </p>
        ) : null}
      </div>
      {cod && !closed ? (
        <p className="rounded-xl bg-secondary px-3 py-2 text-xs font-semibold">{t('COD · Get {0} cash from the rider. The rider keeps the {1} delivery fee.', formatPeso(storeReceives(order)), formatPeso(order.deliveryFee))}</p>
      ) : null}

      {!closed && !order.returnStartedAt ? (
        <div className="rounded-xl border border-border p-3">
          <OrderStepTracker steps={steps} status={order.status} />
        </div>
      ) : null}

      {order.status === 'PENDING_MERCHANT' ? (
        <>
          <Countdown deadline={order.merchantDeadline} />
          <div className="flex gap-2">
            <BusyButton className="flex-1 font-bold" busy={busy} onClick={() => void run(() => api.merchantOrders.confirm(order.id), t('Order confirmed'))}>
              {t('Confirm')}
            </BusyButton>
            <Button className="flex-1" variant="destructive" disabled={busy} onClick={() => setStopping(true)}>{t('Reject')}</Button>
          </div>
        </>
      ) : null}

      {order.status === 'SEARCHING_RIDER' ? <p className="text-sm text-muted-foreground">{order.resumeStatus ? t('The rider could not go on. Finding a new rider. The order stays as it is.') : t('Finding a rider. Do not prepare yet.')}</p> : null}
      {order.status === 'PENDING_PAYMENT' ? (
        <div className="space-y-2">
          <p className="text-sm font-semibold">
            {order.paymentSubmittedAt ? staff ? t('Client says they paid the owner') : t('Client says they paid you') : t('Waiting for the client\'s payment')}
          </p>
          {order.referenceNumber ? <p className="text-xs text-muted-foreground">{t('GCash ref {0}', order.referenceNumber)}</p> : null}
          {order.proofUrl ? (
            <img src={order.proofUrl} alt={t('Payment proof')} className="w-full rounded-lg border border-border object-contain" />
          ) : null}
          {staff && !staff.canConfirmPayments ? (order.paymentSubmittedAt ? <p className="text-sm text-muted-foreground">{ASK_OWNER}</p> : null) : <div className="grid grid-cols-2 gap-2">
            <BusyButton
              className="h-10 font-bold"
              busy={busy} disabled={!order.paymentSubmittedAt}
              onClick={() => void run(() => api.merchantOrders.confirmPayment(order.id), t('Payment confirmed'))}
            >
              {t('Payment received')}
            </BusyButton>
            <BusyButton
              variant="outline"
              className="h-10"
              busy={busy} disabled={!order.paymentSubmittedAt}
              onClick={() => void run(() => api.merchantOrders.notReceived(order.id), t('Marked as not received'))}
            >
              {t('Not received')}
            </BusyButton>
          </div>}
        </div>
      ) : null}

      {order.status === 'PREPARING' ? (
        <div className="space-y-1">
          <p className="text-sm font-semibold">{cod ? t('Rider accepted — start preparing') : t('Payment received — start preparing')}</p>
          <BusyButton className="w-full font-bold" busy={busy} onClick={() => void run(() => api.merchantOrders.ready(order.id), t('Marked ready for rider pickup'))}>
            {t('Ready for rider pickup')}
          </BusyButton>
        </div>
      ) : null}

      {order.status === 'READY_FOR_PICKUP' ? (
        <div className="space-y-2">
          {!cod && !order.riderFeePaidAt ? (
            <>
              <p className="rounded-xl bg-secondary px-3 py-2 text-sm font-semibold">
                {t('Hand {0} to the rider', formatPeso(order.deliveryFee))}
              </p>
              <BusyButton
                className="h-10 w-full font-bold"
                busy={busy}
                onClick={() => void run(() => api.merchantOrders.riderFeePaid(order.id), t('Delivery fee handed over'))}
              >
                {t('Handed to the rider')}
              </BusyButton>
            </>
          ) : null}
          {pickupReady(order) ? (
            <>
              <p className="text-sm text-muted-foreground">{cod ? t('When the rider has paid you {0} and has the order, show them your code.', formatPeso(storeReceives(order))) : t('When the rider has the order, show them your code.')}</p>
              <CodeButton side="show" kind="PICKUP" id={order.id} />
            </>
          ) : null}
          {dispute ? null : <NotThereButton label={t('The rider did not come')} who={t('rider')} onReport={() => api.merchantOrders.notThere(order.id)} />}
        </div>
      ) : null}
      {dispute ? <p role="alert" className="rounded-xl bg-secondary px-3 py-2 text-sm font-medium">{dispute}</p> : null}
      {order.status === 'PICKED_UP' && !order.returnStartedAt ? (
        <p className="text-sm text-muted-foreground">
          {order.waitStartedAt ? t('The rider is at the client\'s address and nobody came yet. They wait 15 minutes, then the order comes back to you.') : t('Pickup confirmed. The client now shows the rider a new code.')}
        </p>
      ) : null}
      {order.status === 'PICKED_UP' && order.returnStartedAt ? (
        <div className="space-y-2 rounded-xl bg-secondary p-3">
          <p className="text-sm font-semibold">{t('The order is coming back')}</p>
          <p className="text-sm">
            {cod
              ? t('The client was not there. Check the items and give the rider back the {0} they paid you.', formatPeso(storeReceives(order)))
              : t('The client was not there. Check the items. You keep the client\'s payment.')}
          </p>
          <BusyButton className="h-11 w-full font-bold" busy={busy} onClick={() => void run(() => api.merchantOrders.returned(order.id), t('Order returned'), true)}>
            {t('Items are back')}
          </BusyButton>
        </div>
      ) : null}

      {showMap && order.rider ? (
        <RiderLiveMap
          pickup={{ lat: order.merchantLat, lng: order.merchantLng, label: order.merchantName }}
          dropoff={{ lat: order.dropoffLat, lng: order.dropoffLng, label: order.dropoffLabel }}
          rider={order.riderLocation}
          route={route}
          height={160}
        />
      ) : null}
      {showMap && eta ? <p className="text-sm font-semibold" role="status">{eta}</p> : null}

      {order.rider ? (
        <p className="text-xs text-muted-foreground">
          {t('Rider: {0}{1}{2}', order.rider.name, order.rider.plateNumber ? ` · ${order.rider.plateNumber}` : '', order.rider.idVerified ? ' ' + t('· ID verified') : '')}
        </p>
      ) : null}
      {storeCanCancel(order.status) ? (
        <Button variant="destructive" className="h-11 w-full font-semibold" disabled={busy} onClick={() => setStopping(true)}>{t('Cancel order')}</Button>
      ) : null}
      {closed && order.declineReason ? <p className="text-xs text-muted-foreground">{order.declineReason}</p> : null}

      <ReasonDialog
        open={stopping}
        title={rejecting ? t('Reject this order?') : t('Cancel this order?')}
        description={rejecting
          ? t('The client has not paid anyone yet. Tell them why.')
          : !cod && order.paymentSubmittedAt
            ? t('The client paid you. You must send {0} back to their GCash. Tell them why you cancel.', formatPeso(order.totalPayable))
            : t('The client and the rider will be told. Say why you cancel.')}
        confirmLabel={rejecting ? t('Reject order') : t('Cancel order')}
        busy={busy}
        onClose={() => setStopping(false)}
        onConfirm={(reason) => void run(
          () => rejecting ? api.merchantOrders.reject(order.id, reason) : api.merchantOrders.storeCancel(order.id, reason),
          rejecting ? t('Order rejected') : t('Order cancelled'), true)}
      />
      </div>
    </li>
  )
}

/** staff: the store the caller works at; without it, their own store. */
export function StoreOrders({ staff }: { staff?: WorkplaceDTO }) {
  const { data, isLoading, mutate } = useStoreOrders(true, staff?.businessId)
  const refreshAll = useRefreshAll()
  const orders = data?.content ?? []
  if (isLoading) return <div className="flex justify-center py-12" role="status"><BrandLoader /></div>
  if (orders.length === 0) return <p className="py-12 text-center text-sm text-muted-foreground">{t('No orders yet. New orders appear here for you to confirm.')}</p>
  return (
    <ul className="space-y-3">
      {orders.map((order) => <OrderRow key={order.id} order={order} staff={staff} onChanged={async () => { await mutate(); await refreshAll() }} />)}
    </ul>
  )
}
