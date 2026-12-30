import { t } from '@/lib/t'
import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SummaryCard } from '@/components/explore/mine/booking-card-parts'
import { orderCover, orderTitle } from '@/lib/card-color'
import { formatPeso } from '@/lib/rider-order'
import type { RiderJobDTO } from '@/types'

/** One open order a rider can take. First to accept wins. */
export function RiderJobCard({ job, onAccept }: { job: RiderJobDTO; onAccept: (job: RiderJobDTO) => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  const cod = job.paymentMethod === 'COD'
  const itemSubtotal = job.itemSubtotal ?? (job.items ?? []).reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  // Older server responses do not send the service fee; it is the rest of the client total.
  const serviceFee = job.serviceFee ?? Math.max(0, Math.round((job.orderTotal - job.deliveryFee - itemSubtotal) * 100) / 100)

  async function accept() {
    setBusy(true)
    try {
      await onAccept(job)
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-bold">
          {t('Delivery · Order #{0}', job.id)}
        </span>
        {job.distanceToPickupKm > 0 ? <span className="text-xs text-muted-foreground">{t('{0} km to pickup', job.distanceToPickupKm.toFixed(1))}</span> : null}
      </div>
      <SummaryCard
        cover={orderCover({ merchantImage: job.merchantImage })}
        title={orderTitle(job.items)}
        label={t('Pick up from')}
        person={{ id: job.id, fullName: job.pickupLabel ?? t('Pickup'), avatarUrl: job.merchantImage ?? null }}
        price={formatPeso(job.deliveryFee)}
        negotiable={false}
        when={t('Runner fee')}
        place={t('Deliver to {0} · {1} km from the store', [job.dropoffBarangay, job.dropoffCity].filter(Boolean).join(', ') || job.dropoffLabel || t('Drop-off'), job.tripKm.toFixed(1))}
      />
      <div className="flex flex-col gap-2 border-t border-border p-4">
      <div className="rounded-xl bg-secondary/60 px-3 py-2 text-xs">
        {job.items?.length ? (
          <ul className="space-y-0.5">
            {job.items.map((item, i) => (
              <li key={i} className="flex justify-between gap-2">
                <span className="min-w-0 truncate">
                  {item.quantity}× {item.productName}
                  {item.notes ? <span className="text-muted-foreground"> · {item.notes}</span> : null}
                </span>
                <span className="shrink-0 text-muted-foreground">{formatPeso(item.unitPrice * item.quantity)}</span>
              </li>
            ))}
          </ul>
        ) : null}
        <div className={job.items?.length ? 'mt-2 space-y-0.5 border-t border-border pt-2' : 'space-y-0.5'}>
          <p className="flex justify-between gap-2">
            <span>{t('Item subtotal')}</span>
            <span>{formatPeso(itemSubtotal)}</span>
          </p>
          {serviceFee > 0 ? (
            <p className="flex justify-between gap-2">
              <span>{t('Service fee{0}', job.feePercent != null ? ` (${job.feePercent}%)` : '')}</span>
              <span>{formatPeso(serviceFee)}</span>
            </p>
          ) : null}
          <p className="flex justify-between gap-2">
            <span>{t('Runner fee')}</span>
            <span className="font-bold text-success-ink">{formatPeso(job.deliveryFee)}</span>
          </p>
          <p className="flex justify-between gap-2 border-t border-border pt-1 font-bold">
            <span>{cod ? t('Client pays cash on delivery') : t('Client pays the store online')}</span>
            <span>{formatPeso(job.orderTotal)}</span>
          </p>
        </div>
      </div>
      <p className="rounded-xl bg-secondary px-3 py-2 text-xs font-semibold">
        {cod
          ? t('Bring {0} cash to pay the store at pickup. Collect {1} from the client at the door.', formatPeso(job.orderTotal - job.deliveryFee), formatPeso(job.orderTotal))
          : t('Collect {0} cash from the store at pickup.', formatPeso(job.deliveryFee))}
      </p>
      <Button className="h-11 w-full font-bold" disabled={busy} onClick={() => void accept()}>
        {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        {t('Accept')}
      </Button>
      </div>
    </li>
  )
}
