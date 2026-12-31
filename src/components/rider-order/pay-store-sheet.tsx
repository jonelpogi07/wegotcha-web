import { t } from '@/lib/t'
import { useEffect, useState } from 'react'
import { GcashPaySheet } from '@/components/gcash'
import { formatPeso, secondsLeft } from '@/lib/rider-order'
import { api } from '@/services/api'
import type { MerchantOrderDTO } from '@/types'
import { celebrate } from '@/lib/done'

/** Pay the store directly: its GCash details, reference and proof, before the payment window closes. */
export function PayStoreSheet({
  order,
  onClose,
  onPaid,
}: {
  order: MerchantOrderDTO
  onClose: () => void
  onPaid?: () => void
}) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const left = secondsLeft(order.paymentDeadline, now)
  const alreadySubmitted = Boolean(order.paymentSubmittedAt)

  return (
    <GcashPaySheet
      title={alreadySubmitted ? t('Send new proof') : t('Pay your order')}
      account={{ name: order.merchantGcashAccountName, number: order.merchantGcashNumber, qrUrl: order.merchantGcashQrUrl }}
      payee={{ name: order.merchantName, label: t('Store GCash') }}
      noAccountText={t('This store has not added its GCash yet. Message the store to ask how to pay.')}
      initialReference={order.referenceNumber}
      initialProof={order.proofUrl}
      submitLabel={alreadySubmitted ? t('Send new proof') : t('I\'ve paid the store')}
      onClose={onClose}
      onSubmit={async (payment) => {
        await api.merchantOrders.payment(order.id, payment)
        await celebrate(alreadySubmitted ? t('New proof sent!') : t('Payment sent!'), { description: t('{0} to {1}. The store will check their GCash.', formatPeso(order.totalPayable), order.merchantName) })
        onPaid?.()
      }}
    >
      <section className="rounded-2xl bg-secondary p-3" aria-label={t('Payment breakdown')}>
        <div className="space-y-1 text-sm">
          <p className="flex justify-between"><span>{t('Item subtotal')}</span><span>{formatPeso(order.itemSubtotal)}</span></p>
          {order.serviceFee > 0 ? (
            <p className="flex justify-between"><span>{t('Service fee ({0}%)', order.feePercent ?? 10)}</span><span>{formatPeso(order.serviceFee)}</span></p>
          ) : null}
          <p className="flex justify-between"><span>{t('Delivery fee')}</span><span>{formatPeso(order.deliveryFee)}</span></p>
          <p className="flex justify-between border-t border-border pt-1 font-extrabold">
            <span>{t('Total payable to the store')}</span>
            <span>{formatPeso(order.totalPayable)}</span>
          </p>
        </div>
      </section>

      {left > 0 ? (
        <p className="text-sm text-muted-foreground">
          {t('Pay within {0}:{1} or the order is cancelled.', Math.floor(left / 60), String(left % 60).padStart(2, '0'))}
        </p>
      ) : order.paymentDeadline && !alreadySubmitted ? (
        <p role="alert" className="text-sm font-semibold text-destructive">{t('Time is up. Do not send money for this order.')}</p>
      ) : null}
    </GcashPaySheet>
  )
}
