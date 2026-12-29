import { dropoffText } from '@/lib/geo'
import { t } from '@/lib/t'
import { CodeButton, NotThereButton } from '@/components/arrival-code'
import { disputeLine } from '@/lib/arrival-code'
import { Link } from 'react-router'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ContactRow, SummaryCard } from '@/components/explore/mine/booking-card-parts'
import { RiderLiveMap } from '@/components/rider-order/rider-live-map'
import { useMerchantOrder, useOrderRoute } from '@/hooks/use-api'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { deliveryLabels, deliverySteps, formatPeso, isMoving, pickupReady, stepIndex, storeReceives } from '@/lib/rider-order'
import { orderCover, orderTitle } from '@/lib/card-color'
import { riderNavigation } from '@/lib/navigate-links'
import { api } from '@/services/api'
import type { MerchantOrderDTO, RiderJobDTO } from '@/types'
import { BrandLoader } from '@/components/brand-loader'

/** The order a rider is holding, with the step actions for its status. */
export function RiderActiveOrder({ job, onChanged }: { job: RiderJobDTO; onChanged: () => Promise<unknown> }) {
  const { data: order, mutate: mutateOrder } = useMerchantOrder(job.id)
  const { data: route } = useOrderRoute(job.id, order != null && isMoving(order))
  const [busy, setBusy] = useState(false)
  const [confirmDrop, setConfirmDrop] = useState(false)

  async function run(action: () => Promise<MerchantOrderDTO>, success: string) {
    setBusy(true)
    try {
      // Show the new status at once; waiting for the next poll left the old button tappable.
      await mutateOrder(await action(), { revalidate: false })
      toast.success(success)
      await onChanged()
    } catch (cause) {
      toast.error(t('Could not update the order'), { description: cause instanceof Error ? cause.message : t('Please try again.') })
    } finally {
      setBusy(false)
    }
  }

  if (!order) {
    return <div className="flex justify-center py-6"><BrandLoader /></div>
  }

  const status = order.status
  const cod = order.paymentMethod === 'COD'
  const riderSteps = deliverySteps('rider', cod)
  const dispute = disputeLine(order)
  const statusLabel = riderSteps[stepIndex(riderSteps, status)]?.label ?? status.replaceAll('_', ' ').toLowerCase()
  const store = { lat: order.merchantLat, lng: order.merchantLng }
  const client = { lat: order.dropoffLat, lng: order.dropoffLng }
  const nav = riderNavigation(status, store, client)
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
        title={orderTitle(order.items)}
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
        trip={{ ...nav, note: toClient ? t('Navigate to the client') : t('Google Maps: you → store → client · Waze: you → store') }}
      />
      <div className="flex flex-col gap-3 border-t border-border p-4">
      <RiderLiveMap
        pickup={{ lat: order.merchantLat, lng: order.merchantLng, label: order.merchantName }}
        dropoff={{ lat: order.dropoffLat, lng: order.dropoffLng, label: order.dropoffLabel }}
        rider={order.riderLocation}
        route={route}
        height={160}
      />

      {status === 'PENDING_PAYMENT' ? (
        <div className="flex flex-col gap-2 rounded-xl bg-secondary p-3">
          <p className="text-sm font-semibold">
            {order.paymentSubmittedAt
              ? t('Client paid the store — waiting for the store to confirm')
              : t('Waiting for the client to pay the store')}
          </p>
          {!order.paymentSubmittedAt ? (
            <Button variant="destructive" className="h-11" disabled={busy} onClick={() => setConfirmDrop(true)}>
              {t('Drop order')}
            </Button>
          ) : null}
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
                : t('Collect {0} from the store', formatPeso(order.deliveryFee))}
            </p>
          )}
          <CodeButton
            side="enter"
            kind="PICKUP"
            id={job.id}
            disabled={!pickupReady(order)}
            label={cod ? t('Enter the store\'s code · Paid {0}', formatPeso(storeReceives(order))) : undefined}
          />
          {!pickupReady(order) ? (
            <Button
              variant="outline"
              className="h-10"
              disabled={busy}
              onClick={() => void run(() => api.merchantOrders.riderFeeReport(job.id), t('Reported to admin'))}
            >
              {t('Store did not pay')}
            </Button>
          ) : null}
        </div>
      ) : null}

      {status === 'PICKED_UP' ? <CodeButton side="enter" kind="DELIVERY" id={job.id} label={cod ? t('Collect {0}, then enter the client\'s code', formatPeso(order.totalPayable)) : undefined} /> : null}
      {dispute ? <p role="status" className="rounded-xl bg-secondary px-3 py-2 text-sm">{dispute}</p> : status === 'READY_FOR_PICKUP' || status === 'PICKED_UP' ? (
        <NotThereButton
          label={toClient ? t('The client is not here') : t('The store is not here')}
          who={toClient ? t('client') : t('store')}
          onReport={() => api.merchantOrders.notThere(job.id)}
        />
      ) : null}

      <Link to={`/orders/${job.id}`} className="flex min-h-11 items-center justify-center text-sm font-semibold text-[var(--accent-ink)]">
        {t('Open the order')}
      </Link>

      <ConfirmDialog
        open={confirmDrop}
        onOpenChange={setConfirmDrop}
        title={t('Drop this order?')}
        description={t('The client has not paid yet. The order goes back to other riders.')}
        cancelLabel={t('Keep order')}
        confirmLabel={t('Drop order')}
        intent="destructive"
        loading={busy}
        onConfirm={async () => {
          setConfirmDrop(false)
          await run(() => api.merchantOrders.drop(job.id), t('Order dropped'))
        }}
      />
      </div>
    </section>
  )
}
