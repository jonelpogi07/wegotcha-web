import { t } from '@/lib/t'
import { Link } from 'react-router'
import { useMyRiderOrders } from '@/hooks/use-api'
import { ContactRow, SummaryCard } from '@/components/explore/mine/booking-card-parts'
import { buttonVariants } from '@/components/ui/button'
import { orderCover, orderTitle } from '@/lib/card-color'
import { timeAgo } from '@/lib/format'
import { dropoffText } from '@/lib/geo'
import { formatPeso } from '@/lib/rider-order'
import { cn } from '@/lib/utils'
import type { MerchantOrderDTO } from '@/types'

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
  const orders = [...(data?.delivery ?? [])].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  if (orders.length === 0) return null
  return (
    <section aria-label={t('My orders')} className="flex flex-col gap-3">
      <h2 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">{t('My orders ({0})', orders.length)}</h2>
      {orders.map((order) => <MyOrderCard key={order.id} order={order} />)}
    </section>
  )
}

function MyOrderCard({ order }: { order: MerchantOrderDTO }) {
  const next = order.status === 'PICKED_UP' ? t('Show code') : order.status === 'DELIVERED' && !order.storeRated ? t('★ Rate') : null
  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold">{STATUS_LABELS[order.status] ?? order.status}</span>
        <span className="text-xs text-muted-foreground">{t('Order #{0}', order.id)} · {timeAgo(order.createdAt)}</span>
      </div>
      <SummaryCard
        href={`/orders/${order.id}`}
        cover={orderCover({ merchantImage: order.merchantImage })}
        title={orderTitle(order.items)}
        label={t('You ordered from')}
        person={{ id: order.merchantId, fullName: order.merchantName, avatarUrl: order.merchantImage ?? null }}
        price={formatPeso(order.totalPayable)}
        negotiable={false}
        when={null}
        place={t('Deliver to {0}', dropoffText(order))}
      />
      <ContactRow name={order.merchantName} chatId={order.storeChatThreadId} />
      {next ? (
        <div className="border-t border-border px-4 py-3">
          <Link to={`/orders/${order.id}`} className={cn(buttonVariants(), 'h-11 w-full font-bold')}>{next}</Link>
        </div>
      ) : null}
    </article>
  )
}
