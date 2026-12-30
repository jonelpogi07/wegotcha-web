import { useEffect, useState } from 'react'
import { t } from '@/lib/t'
import { NotThereButton } from '@/components/arrival-code'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { BusyButton } from '@/components/done'
import { Button } from '@/components/ui/button'
import { doorStage, formatPeso, secondsLeft, storeReceives } from '@/lib/rider-order'
import { api } from '@/services/api'
import type { MerchantOrderDTO } from '@/types'

type Run = (action: () => Promise<MerchantOrderDTO>, success: string) => Promise<void>

/** The rider is at the door and nobody comes: tell the client, wait 15 minutes, then bring the order back. */
export function DoorWait({ order, busy, run }: { order: MerchantOrderDTO; busy: boolean; run: Run }) {
  const [now, setNow] = useState(() => new Date())
  const [asking, setAsking] = useState(false)
  const stage = doorStage(order, now)
  useEffect(() => {
    if (!order.waitStartedAt) return
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [order.waitStartedAt])

  if (stage === 'returning') {
    return (
      <div className="flex flex-col gap-2 rounded-xl bg-secondary p-3">
        <p className="text-sm font-semibold">{t('Bring the order back to {0}', order.merchantName)}</p>
        <p className="text-sm">
          {order.paymentMethod === 'COD'
            ? t('Give the items back and get your {0}. Then the store taps Items are back.', formatPeso(storeReceives(order)))
            : t('Give the items back. You keep the {0} delivery fee. Then the store taps Items are back.', formatPeso(order.deliveryFee))}
        </p>
        <NotThereButton label={t('The store is not here')} who={t('store')} onReport={() => api.merchantOrders.notThere(order.id)} />
      </div>
    )
  }

  if (stage) {
    const left = secondsLeft(order.waitEndsAt, now)
    return (
      <div className="flex flex-col gap-2 rounded-xl bg-secondary p-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold">{stage === 'waiting' ? t('Waiting for the client') : t('You waited 15 minutes')}</p>
          {stage === 'waiting' ? <p role="timer" className="text-xl font-extrabold tabular-nums">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p> : null}
        </div>
        <p className="text-sm">
          {stage === 'waiting'
            ? t('We told the client you are here. Call or message them too. Stay at the pin and keep wegotcha open. If you leave, the 15 minutes start again.')
            : t('The client did not come. You can bring the order back to the store now.')}
        </p>
        <BusyButton className="h-11 font-bold" busy={busy} disabled={stage === 'waiting'} onClick={() => void run(() => api.merchantOrders.startReturn(order.id), t('Go back to the store'))}>
          {t('Return to the store')}
        </BusyButton>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <Button variant="outline" className="h-11 font-semibold" onClick={() => setAsking(true)}>{t('The client is not here')}</Button>
      <NotThereButton label={t('The pin is wrong')} who={t('client')} onReport={() => api.merchantOrders.notThere(order.id)} />
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title={t('Start the 15-minute wait?')}
        description={t('You must be at the client\'s pin. We tell the client you are here. If they do not come in 15 minutes, you can bring the order back to the store.')}
        cancelLabel={t('Go back')}
        confirmLabel={t('Start waiting')}
        loading={busy}
        onConfirm={async () => {
          await run(() => api.merchantOrders.startWait(order.id), t('We told the client you are here'))
          setAsking(false)
        }}
      />
    </div>
  )
}
