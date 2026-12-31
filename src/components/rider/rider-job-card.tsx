import { t } from '@/lib/t'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { SummaryCard } from '@/components/explore/mine/booking-card-parts'
import { orderCover } from '@/lib/card-color'
import { formatPeso } from '@/lib/rider-order'
import type { RiderJobDTO } from '@/types'
import { BusyIcon } from '@/components/done'

/** One open order a rider can take. First to accept wins. */
export function RiderJobCard({ job, onAccept }: { job: RiderJobDTO; onAccept: (job: RiderJobDTO) => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  const cod = job.paymentMethod === 'COD'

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
        title={job.pickupLabel ?? t('Pickup')}
        hideTitle
        label={t('Pick up from')}
        person={{ id: job.id, fullName: job.pickupLabel ?? t('Pickup'), avatarUrl: job.merchantImage ?? null }}
        price={formatPeso(job.deliveryFee)}
        negotiable={false}
        when={t('Runner fee')}
        place={t('Deliver to {0} · {1} km from the store', [job.dropoffBarangay, job.dropoffCity].filter(Boolean).join(', ') || job.dropoffLabel || t('Drop-off'), job.tripKm.toFixed(1))}
        detail={(job.items ?? []).map((item) => `${item.quantity}× ${item.productName}`).join(', ')}
      />
      <div className="flex flex-col gap-2 border-t border-border p-4">
      <p className="rounded-xl bg-secondary px-3 py-2 text-xs font-semibold">
        {cod
          ? t('Bring {0} cash to pay the store at pickup. Collect {1} from the client at the door.', formatPeso(job.orderTotal - job.deliveryFee), formatPeso(job.orderTotal))
          : t('Collect {0} cash from the store at pickup.', formatPeso(job.deliveryFee))}
        {cod ? <span className="mt-1 block">{t('If the client does not show up, bring the items back. The store returns your {0}, and no delivery fee is paid.', formatPeso(job.orderTotal - job.deliveryFee))}</span> : null}
      </p>
      <Button className="h-11 w-full font-bold" disabled={busy} onClick={() => void accept()}>
        {busy ? <BusyIcon /> : null}
        {t('Accept')}
      </Button>
      </div>
    </li>
  )
}
