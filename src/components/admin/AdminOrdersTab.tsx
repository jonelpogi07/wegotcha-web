import { PickupPhoto } from '@/components/rider/pickup-photo'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ChevronRight, Search } from 'lucide-react'
import { toast } from 'sonner'
import { useSWRConfig } from 'swr'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAdminOrders, useFlaggedRiderOrders, useUnpaidRiderFees } from '@/hooks/use-admin-api'
import { canMarkChecked, FLAG_TEXT, ORDER_STATUS_LABELS, problemOrders } from '@/lib/admin-orders'
import { disputeLine } from '@/lib/arrival-code'
import { cloudinaryUrl } from '@/lib/cloudinary'
import { formatManilaDateTime } from '@/lib/date-time'
import { formatPeso, isClosedOrder } from '@/lib/rider-order'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'
import type { MerchantOrderDTO, MerchantOrderStatus } from '@/types'
import { AdminDateRangeFilter, DEFAULT_ADMIN_DATE_RANGE, getAdminDateRangeBounds } from './AdminDateRangeFilter'
import { Choices, EmptyState, Loading, Pagination, StatusPill, useDebouncedValue } from './admin-shared'

const statusTone = (status: MerchantOrderStatus) =>
  status === 'DELIVERED' ? 'green' : isClosedOrder(status) ? 'red' : 'blue'

const payment = (order: MerchantOrderDTO) => (order.paymentMethod === 'COD' ? 'Cash on delivery' : 'GCash')

export function AdminOrdersTab({ needsChecking, onNeedsCheckingChange }: {
  needsChecking: boolean
  onNeedsCheckingChange: (needsChecking: boolean) => void
}) {
  return (
    <div className="flex flex-col gap-4 py-4">
      <Choices
        className="px-4"
        label="Which orders"
        value={needsChecking ? 'check' : 'all'}
        onChange={(value) => onNeedsCheckingChange(value === 'check')}
        options={[{ value: 'all', label: 'All orders' }, { value: 'check', label: 'Needs checking' }]}
      />
      {needsChecking ? <OrdersToCheck /> : <AllOrders />}
    </div>
  )
}

function AllOrders() {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<'ALL' | MerchantOrderStatus>('ALL')
  const [range, setRange] = useState(DEFAULT_ADMIN_DATE_RANGE)
  const [page, setPage] = useState(0)
  const q = useDebouncedValue(query).trim()
  const bounds = useMemo(() => getAdminDateRangeBounds(range), [range])
  const { data, error, isLoading, mutate } = useAdminOrders({
    q: q || undefined,
    status: status === 'ALL' ? undefined : status,
    ...bounds,
    page,
    size: 20,
  })
  const rows = data?.content ?? []

  return (
    <>
      <div className="grid gap-2 px-4 lg:grid-cols-[minmax(0,1fr)_14rem_14rem]">
        <div className="relative min-w-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={query}
            onChange={(event) => { setQuery(event.target.value); setPage(0) }}
            placeholder="Order number, store or customer"
            aria-label="Search orders"
            className="h-11 pl-9"
          />
        </div>
        <Select value={status} onValueChange={(value) => { setStatus((value as typeof status) ?? 'ALL'); setPage(0) }}>
          <SelectTrigger aria-label="Order status" className="h-11 data-[size=default]:h-11">
            <SelectValue>{status === 'ALL' ? 'Any status' : ORDER_STATUS_LABELS[status]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Any status</SelectItem>
            {(Object.keys(ORDER_STATUS_LABELS) as MerchantOrderStatus[]).map((item) => (
              <SelectItem key={item} value={item}>{ORDER_STATUS_LABELS[item]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <AdminDateRangeFilter value={range} onChange={(value) => { setRange(value); setPage(0) }} />
      </div>

      {error && !data ? (
        <EmptyState title="Could not load orders" body={error.message} onRetry={() => void mutate()} />
      ) : isLoading && !data ? (
        <Loading label="Loading orders" />
      ) : rows.length === 0 ? (
        <EmptyState title="No orders found" body="Store orders show up here. Try another search or date." />
      ) : (
        <ul className="mx-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {rows.map((order) => (
            <li key={order.id}>
              <Link
                to={`/orders/${order.id}`}
                className="flex items-center gap-3 px-4 py-3 outline-none transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="truncate text-sm font-semibold">{order.merchantName}</span>
                    <span className="shrink-0 text-sm font-semibold tabular-nums">{formatPeso(order.totalPayable)}</span>
                  </span>
                  <span className="mt-0.5 block text-xs text-pretty text-muted-foreground">
                    #{order.id} · {order.clientName} · {order.rider ? `Rider ${order.rider.name}` : 'No rider yet'}
                  </span>
                  <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                    <StatusPill label={ORDER_STATUS_LABELS[order.status]} tone={statusTone(order.status)} />
                    {payment(order)} · {formatManilaDateTime(order.createdAt, { dateStyle: 'medium', timeStyle: 'short' })}
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={data?.number ?? page} totalPages={data?.totalPages ?? 1} totalElements={data?.totalElements ?? 0} onPageChange={setPage} />
    </>
  )
}

/** Flagged orders and unpaid delivery fees, with everything an admin can do about them. */
function OrdersToCheck() {
  const flagged = useFlaggedRiderOrders()
  const fees = useUnpaidRiderFees()
  const { mutate } = useSWRConfig()
  const [saving, setSaving] = useState(false)
  const [closing, setClosing] = useState<MerchantOrderDTO | null>(null)
  const [suspending, setSuspending] = useState<MerchantOrderDTO | null>(null)

  async function run(action: () => Promise<unknown>, done: string) {
    setSaving(true)
    try {
      await action()
      toast.success(done)
      setClosing(null)
      setSuspending(null)
      await Promise.all([flagged.mutate(), fees.mutate(), mutate('/admin/overview')])
    } catch (cause) {
      toast.error('Could not save that', { description: cause instanceof Error ? cause.message : 'Please try again.' })
    } finally {
      setSaving(false)
    }
  }

  const error = flagged.error ?? fees.error
  if (error && !(flagged.data && fees.data)) {
    return <EmptyState title="Could not load the orders to check" body={error.message} onRetry={() => { void flagged.mutate(); void fees.mutate() }} />
  }
  if (!flagged.data || !fees.data) return <Loading label="Loading orders to check" />

  const orders = problemOrders(flagged.data.delivery, fees.data)
  if (orders.length === 0 && fees.data.length === 0) {
    return <EmptyState title="No orders to check" body="Orders with a problem and unpaid delivery fees show up here." />
  }

  return (
    <div className="flex flex-col gap-6 px-4">
      {orders.length > 0 ? (
        <section className="flex flex-col gap-3" aria-labelledby="orders-problem">
          <h2 id="orders-problem" className="text-base font-bold">Something went wrong</h2>
          <ul className="flex flex-col gap-3">
            {orders.map((order) => (
              <CheckCard key={order.id} order={order} reason={FLAG_TEXT[order.flagReason ?? ''] ?? 'This order needs a look.'}>
                {disputeLine(order) ? (
                  <>
                    {order.status === 'PICKED_UP' ? (
                      <Button className="h-11" disabled={saving} onClick={() => void run(() => api.merchantOrders.confirmDelivered(order.id), 'Order marked as delivered')}>It arrived</Button>
                    ) : null}
                    <Button className="h-11" variant="outline" disabled={saving} onClick={() => setClosing(order)}>Close order</Button>
                  </>
                ) : null}
                {canMarkChecked(order) ? (
                  <Button className="h-11" disabled={saving} onClick={() => void run(() => api.admin.markOrderChecked(order.id), 'Order marked as checked')}>Mark checked</Button>
                ) : null}
                {order.rider ? (
                  <Button className="h-11" variant="destructive" disabled={saving} onClick={() => setSuspending(order)}>Suspend rider</Button>
                ) : null}
              </CheckCard>
            ))}
          </ul>
        </section>
      ) : null}

      {fees.data.length > 0 ? (
        <section className="flex flex-col gap-3" aria-labelledby="orders-fees">
          <h2 id="orders-fees" className="text-base font-bold">Delivery fee not paid yet</h2>
          <ul className="flex flex-col gap-3">
            {fees.data.map((order) => (
              <CheckCard
                key={order.id}
                order={order}
                reason={`${order.riderFeeReportedAt ? 'The rider says the store has not paid' : 'The store has not confirmed paying'} the ${formatPeso(order.deliveryFee)} delivery fee.`}
              >
                <Button className="h-11" disabled={saving} onClick={() => void run(() => api.admin.markRiderFeePaid(order.id), 'Delivery fee marked as paid')}>Mark paid</Button>
              </CheckCard>
            ))}
          </ul>
        </section>
      ) : null}

      <ConfirmDialog
        open={closing !== null}
        onOpenChange={(open) => !open && setClosing(null)}
        title={`Close order #${closing?.id}?`}
        description={closing?.flagReason === 'CLIENT_NOT_RECEIVED'
          ? 'The order is cancelled, the rider takes the loss, and the store pays no service fee. Everyone is told who pays whom. This cannot be undone.'
          : 'The order is cancelled and the store pays no service fee. Everyone is told it was closed, but not who pays whom: settle that with them. This cannot be undone.'}
        cancelLabel="Go back"
        confirmLabel="Close order"
        intent="destructive"
        loading={saving}
        onConfirm={() => { if (closing) void run(() => api.merchantOrders.closeUndelivered(closing.id), 'Order closed') }}
      />
      <ConfirmDialog
        open={suspending !== null}
        onOpenChange={(open) => !open && setSuspending(null)}
        title={`Suspend ${suspending?.rider?.name ?? 'this rider'}?`}
        description="They cannot take orders until an admin reinstates them. Unpaid orders they hold are released."
        cancelLabel="Go back"
        confirmLabel="Suspend rider"
        intent="destructive"
        loading={saving}
        onConfirm={() => {
          const rider = suspending?.rider
          if (rider) void run(() => api.admin.moderatePartnerRider(rider.id, { action: 'SUSPEND', note: suspending?.flagReason ?? 'Suspended from a flagged order' }), 'Rider suspended')
        }}
      />
    </div>
  )
}

function CheckCard({ order, reason, children }: { order: MerchantOrderDTO; reason: string; children: React.ReactNode }) {
  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="min-w-0 text-sm font-bold break-words">#{order.id} · {order.merchantName}</h3>
          <StatusPill label={ORDER_STATUS_LABELS[order.status]} tone={statusTone(order.status)} />
        </div>
        <p className="text-sm text-pretty">{reason}</p>
        <p className="text-xs text-muted-foreground">
          {order.clientName} · {order.rider ? `Rider ${order.rider.name}` : 'No rider'} · {formatPeso(order.totalPayable)} · {payment(order)}
        </p>
      </div>
      {order.flagReason === 'STORE_NOT_THERE' && order.notTherePhotoUrl ? (
        <a href={order.notTherePhotoUrl} target="_blank" rel="noreferrer" className="w-fit rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <img src={cloudinaryUrl(order.notTherePhotoUrl, 400)} alt="The rider's photo of the closed store" className="size-32 rounded-xl border border-border object-cover" />
        </a>
      ) : null}
      <PickupPhoto url={order.pickupPhotoUrl} />
      <div className="flex flex-wrap gap-2">
        {children}
        <Link to={`/orders/${order.id}`} className={cn(buttonVariants({ variant: 'ghost' }), 'h-11')}>Open order</Link>
      </div>
    </li>
  )
}
