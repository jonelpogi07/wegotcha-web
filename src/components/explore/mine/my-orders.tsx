import { t } from '@/lib/t'
import { Link } from 'react-router'
import { useMyRiderOrders } from '@/hooks/use-api'
import { formatPeso } from '@/lib/rider-order'

const STATUS_LABELS: Record<string, string> = {
  PENDING_MERCHANT: t('Waiting for store'),
  SEARCHING_RIDER: t('Finding a rider'),
  PENDING_PAYMENT: t('Pay the store'),
  PREPARING: t('Preparing your order'),
  READY_FOR_PICKUP: t('Ready for rider pickup'),
  PICKED_UP: t('On the way'),
  DELIVERED: t('Delivered'),
  REJECTED_BY_MERCHANT: t('Declined by store'),
  CANCELLED: t('Cancelled'),
  EXPIRED: t('Expired'),
}

export function MyOrders() {
  const { data } = useMyRiderOrders()
  const orders = [
    ...(data?.delivery ?? []).map((order) => ({
      key: `delivery-${order.id}`,
      to: `/orders/${order.id}`,
      title: order.merchantName,
      kind: t('Order #{0}', order.id),
      status: order.status,
      showCode: order.status === 'PICKED_UP',
      rate: order.status === 'DELIVERED' && !order.storeRated,
      total: order.totalPayable,
      createdAt: order.createdAt,
    })),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

  if (orders.length === 0) return null
  return (
    <section aria-label={t('My orders')} className="flex flex-col gap-2">
      <h2 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">{t('My orders ({0})', orders.length)}</h2>
      {orders.map((order) => (
        <Link key={order.key} to={order.to} className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3">
          <div className="min-w-0">
            <p className="truncate font-semibold">{order.title}</p>
            <p className="truncate text-xs text-muted-foreground">
              {order.kind} · {STATUS_LABELS[order.status] ?? order.status} · {formatPeso(order.total)}
            </p>
          </div>
          <span className="shrink-0 text-xs font-semibold text-[var(--accent-ink)]">{order.showCode ? t('Show code') : order.rate ? t('★ Rate') : t('View')}</span>
        </Link>
      ))}
    </section>
  )
}
