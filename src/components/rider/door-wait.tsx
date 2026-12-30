import { useEffect, useState } from 'react'
import { Camera } from 'lucide-react'
import { toast } from 'sonner'
import { t } from '@/lib/t'
import { NotThereButton } from '@/components/arrival-code'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { BusyButton } from '@/components/done'
import { Button } from '@/components/ui/button'
import { useRefreshAll } from '@/hooks/use-api'
import { done } from '@/lib/done'
import { atStore, doorStage, formatPeso, secondsLeft, storeReceives } from '@/lib/rider-order'
import { uploadOrderProof } from '@/lib/upload'
import { api } from '@/services/api'
import type { MerchantOrderDTO } from '@/types'

type Run = (action: () => Promise<MerchantOrderDTO>, success: string) => Promise<void>

/** The rider is at a closed store: only there, and only with a photo, can they tell admin. */
export function StoreNotThere({ order }: { order: MerchantOrderDTO }) {
  const refreshAll = useRefreshAll()
  const [open, setOpen] = useState(false)
  const [photo, setPhoto] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)

  async function report() {
    if (!photo) return
    setSaving(true)
    try {
      await api.merchantOrders.notThere(order.id, await uploadOrderProof(photo))
      await done(t('Admin was told'))
      setOpen(false)
      await refreshAll()
    } catch (e) {
      toast.error(t('Could not send the report'), { description: e instanceof Error ? e.message : t('Please try again.') })
    } finally {
      setSaving(false)
    }
  }

  // The pop-up stays open if the GPS jumps while the rider is taking the photo; the server checks the place again.
  if (!open && !atStore(order, order.riderLocation)) {
    return <p className="text-xs text-muted-foreground">{t('If nobody is at the store when you get there, you can report it here.')}</p>
  }
  return (
    <>
      <Button variant="destructive" className="h-11 w-full font-semibold" onClick={() => { setPhoto(null); setOpen(true) }}>{t('Nobody is at the store')}</Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={t('Is nobody at the store?')}
        description={t('Message the store first. If nobody comes, take a photo of the closed store. Admin will check it. A false report can get you suspended.')}
        cancelLabel={t('Go back')}
        confirmLabel={t('Tell admin')}
        intent="destructive"
        loading={saving}
        disabled={!photo}
        onConfirm={report}
      >
        {/* capture opens the camera on phones; a computer still shows its file picker. */}
        <label className="flex h-11 w-fit cursor-pointer items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold focus-within:ring-2 focus-within:ring-ring">
          <Camera className="size-4" aria-hidden="true" />
          {photo ? t('Photo added. Take again') : t('Take photo')}
          <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={saving} onChange={(e) => setPhoto(e.target.files?.[0] ?? photo)} />
        </label>
      </ConfirmDialog>
    </>
  )
}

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
        {order.flagReason === 'STORE_NOT_THERE'
          ? <p role="status" className="text-sm font-semibold">{t('Keep the items safe. Admin will contact you and the store.')}</p>
          : <StoreNotThere order={order} />}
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
