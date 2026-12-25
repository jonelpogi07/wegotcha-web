import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { GcashPaySheet } from '@/components/gcash'
import { formatPeso, secondsLeft } from '@/lib/rider-order'
import { api } from '@/services/api'
import type { MerchantOrderDTO } from '@/types'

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
      title={alreadySubmitted ? 'Send new proof' : 'Pay your order'}
      account={{ name: order.merchantGcashAccountName, number: order.merchantGcashNumber, qrUrl: order.merchantGcashQrUrl }}
      payee={{ name: order.merchantName, label: 'Store GCash' }}
      noAccountText="This store has not added its GCash yet. Message the store to ask how to pay."
      initialReference={order.referenceNumber}
      initialProof={order.proofUrl}
      submitLabel={alreadySubmitted ? 'Send new proof' : "I've paid the store"}
      onClose={onClose}
      onSubmit={async (payment) => {
        await api.merchantOrders.payment(order.id, payment)
        toast.success(alreadySubmitted ? 'New proof sent' : 'Payment sent to the store')
        onPaid?.()
      }}
    >
      <section className="rounded-2xl bg-secondary p-3" aria-label="Payment breakdown">
        <div className="space-y-1 text-sm">
          <p className="flex justify-between"><span>Item subtotal</span><span>{formatPeso(order.itemSubtotal)}</span></p>
          {order.serviceFee > 0 ? (
            <p className="flex justify-between"><span>Service fee ({order.feePercent ?? 10}%)</span><span>{formatPeso(order.serviceFee)}</span></p>
          ) : null}
          <p className="flex justify-between"><span>Delivery fee</span><span>{formatPeso(order.deliveryFee)}</span></p>
          <p className="flex justify-between border-t border-border pt-1 font-extrabold">
            <span>Total payable to the store</span>
            <span>{formatPeso(order.totalPayable)}</span>
          </p>
        </div>
      </section>

      {left > 0 ? (
        <p className="text-sm text-muted-foreground">
          Pay within {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')} or the rider is released.
        </p>
      ) : null}
    </GcashPaySheet>
  )
}
