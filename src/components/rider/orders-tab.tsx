import { t } from '@/lib/t'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ChevronRight, SearchX, Truck } from 'lucide-react'
import { toast } from 'sonner'
import { buttonVariants } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ToggleSwitch } from '@/components/ui/toggle-switch'
import { loginHref } from '@/components/require-auth'
import { RiderActiveOrder } from '@/components/rider/rider-active-order'
import { RiderJobCard } from '@/components/rider/rider-job-card'
import { useActiveRiderJobs, useAvailableRiderJobs, useEarnings, useMyPartnerRider } from '@/hooks/use-api'
import { useRiderLocation } from '@/hooks/use-rider-location'
import { useAuth } from '@/lib/auth'
import { api } from '@/services/api'
import { presetToDayRange } from '@/lib/date-range-presets'
import { totalsOf } from '@/lib/earnings'
import { canDeliver, formatPeso, linkedFirst, linkedOrderState, sortOpenOrders, type OrderSort } from '@/lib/rider-order'
import { cn } from '@/lib/utils'
import type { RiderJobDTO, RiderPaymentMethod } from '@/types'
import { BrandLoader } from '@/components/brand-loader'
import { done, say } from '@/lib/done'

type OrdersPill = 'available' | 'mine'


const SORT_OPTIONS: readonly { value: OrderSort; label: string }[] = [
  { value: 'server', label: t('Default') },
  { value: 'new', label: t('Newest') },
  { value: 'fee', label: t('Highest fee') },
]

/** Same folding the Explore search uses: no accents, lowercase, words only. */
function fold(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

function matchesQuery(job: RiderJobDTO, query: string) {
  const q = fold(query)
  if (!q) return !query.trim() // a symbol alone matches no address
  const haystack = fold(`${job.pickupLabel ?? ''} ${job.dropoffLabel ?? ''}`)
  return q.split(' ').every((word) => haystack.includes(word))
}

const PILLS: readonly { id: OrdersPill; label: string }[] = [
  { id: 'available', label: t('Available') },
  { id: 'mine', label: t('My deliveries') },
]

/** Payment filter for both lists, drawn in the Explore header where every other tab keeps its chips. */
export function OrdersPaymentChips({ value, onChange }: {
  value: RiderPaymentMethod | null
  onChange: (value: RiderPaymentMethod | null) => void
}) {
  return (
    <div role="group" aria-label={t('Payment filter')} className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 py-1">
      <FilterChip active={value === null} onClick={() => onChange(null)}>{t('All')}</FilterChip>
      <FilterChip active={value === 'COD'} onClick={() => onChange(value === 'COD' ? null : 'COD')}>{t('COD')}</FilterChip>
      <FilterChip active={value === 'ONLINE_PAYMENT'} onClick={() => onChange(value === 'ONLINE_PAYMENT' ? null : 'ONLINE_PAYMENT')}>{t('Payment First')}</FilterChip>
    </div>
  )
}

/** Explore → Deliveries: the rider's side of merchant deliveries (apply, go available, accept, run active orders). */
export function OrdersTab({ query = '', payment }: { query?: string; payment: RiderPaymentMethod | null }) {
  const { isAuthenticated, user } = useAuth()
  const { data: rider, isLoading, error, mutate } = useMyPartnerRider()
  const approved = rider?.status === 'APPROVED'
  const rides = canDeliver(rider)
  const { data: active, error: activeError, mutate: mutateActive } = useActiveRiderJobs(rides)
  const { lat, lng, error: locationError } = useRiderLocation(rides && (Boolean(rider?.isAvailable) || (active ?? []).some((job) => !job.riderDeliveredAt)))
  const { data: jobs, error: jobsError, mutate: mutateJobs } = useAvailableRiderJobs(approved && Boolean(rider?.isAvailable), lat, lng)
  // Orders that arrived while this tab was open: badge on the pill and a toast, so a new job never slips by.
  const seenJobIds = useRef<Set<number> | null>(null)
  const [newJobs, setNewJobs] = useState(0)
  useEffect(() => {
    if (!jobs) return
    const seen = seenJobIds.current
    seenJobIds.current = new Set(jobs.map((job) => job.id))
    if (!seen) return
    const fresh = jobs.filter((job) => !seen.has(job.id))
    if (fresh.length === 0) return
    setNewJobs((count) => count + fresh.length)
    toast.success(fresh.length === 1 ? t('New order available') : t('{0} new orders available', fresh.length), {
      description: fresh[0].pickupLabel ?? undefined,
    })
  }, [jobs])
  const [toggling, setToggling] = useState(false)
  // Default: keep the order the server sends.
  const [sort, setSort] = useState<OrderSort>('server')
  // The pill lives in the URL (like the other tabs) so Back from an order lands on the same pill.
  const [searchParams, setSearchParams] = useSearchParams()
  const pillParam = searchParams.get('pill')
  const picked: OrdersPill | null = pillParam === 'mine' || pillParam === 'available' ? pillParam : null
  // The delivery a notification is about.
  const linkedOrder = Number(searchParams.get('order')) || null
  // The saved list can be older than the notification, so it is loaded again before an order is called gone.
  const [checkedOrder, setCheckedOrder] = useState<number | null>(null)
  const seesJobs = approved && Boolean(rider?.isAvailable)
  useEffect(() => {
    if (linkedOrder === null || !seesJobs) return
    let current = true
    void Promise.allSettled([mutateJobs(), mutateActive()]).then(() => { if (current) setCheckedOrder(linkedOrder) })
    return () => { current = false }
  }, [linkedOrder, seesJobs, mutateJobs, mutateActive])
  const linkedState = linkedOrderState(linkedOrder, jobs, active)
  function setPicked(next: OrdersPill) {
    if (next === 'available') setNewJobs(0)
    setSearchParams((params) => {
      params.set('pill', next)
      params.delete('order')
      return params
    }, { replace: true })
  }

  async function setAvailable(available: boolean) {
    setToggling(true)
    try {
      await api.partnerRiders.setAvailable(available)
      say(available ? t('You are available for orders') : t('You will not get orders now'))
      await mutate()
      await mutateJobs()
    } catch (cause) {
      toast.error(t('Could not update your availability'), { description: cause instanceof Error ? cause.message : t('Please try again.') })
    } finally {
      setToggling(false)
    }
  }

  async function accept(job: RiderJobDTO) {
    try {
      await api.merchantOrders.accept(job.id)
      await done(t('You took the order'))
      setNewJobs(0)
      await mutateJobs()
      await mutateActive()
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : t('Please try again.')
      toast.error(message.includes('Another rider took this') ? t('Another rider took this') : t('Could not accept the order'), { description: message })
      await mutateJobs()
    }
  }

  if (!isAuthenticated) {
    return (
      <section className="flex flex-col items-center gap-3 px-4 py-10 text-center">
        <p className="text-sm font-semibold">{t('Log in to deliver orders.')}</p>
        <Link to={loginHref('/explore?tab=orders')} className={cn(buttonVariants(), 'h-11 w-full max-w-xs font-bold')}>
          {t('Log in or sign up')}
        </Link>
      </section>
    )
  }

  if (user?.role === 'ADMIN') {
    return <p className="px-4 py-10 text-center text-sm text-muted-foreground">{t('Admin accounts can\'t deliver orders.')}</p>
  }

  if (isLoading && !error) {
    return <div className="flex justify-center py-12"><BrandLoader /></div>
  }

  if (!rider || !rides || (!approved && (active !== undefined || activeError) && !active?.length)) {
    return (
      <section className="flex flex-col items-center gap-3 px-4 py-10 text-center">
        <p className="text-sm font-semibold">{rider && rides ? t('Your Partner Rider account is suspended. Open Rider Dashboard for details.') : t('Only approved Partner Riders can take orders.')}</p>
        <Link to="/rider-dashboard" className={cn(buttonVariants(), 'h-11 w-full max-w-xs font-bold')}>
          {t('Open Rider Dashboard')}
        </Link>
      </section>
    )
  }

  // Wait for active deliveries so the default pill doesn't flip after first paint.
  if (active === undefined && !activeError) {
    return <div className="flex justify-center py-12"><BrandLoader /></div>
  }

  const activeJobs = (active ?? []).filter((job) => matchesQuery(job, query))
  const shownJobs = activeJobs.filter((job) => payment === null || job.paymentMethod === payment)
  const openJobs = jobs ?? []
  const availableJobs = linkedFirst(sortOpenOrders(
    openJobs.filter((job) => matchesQuery(job, query) && (payment === null || job.paymentMethod === payment)),
    sort,
  ), openJobs, linkedOrder)
  const filtering = Boolean(query) || payment !== null
  const pill = !approved || linkedState === 'mine' ? 'mine' : picked ?? (activeJobs.length > 0 ? 'mine' : 'available')
  const orderCount = pill === 'mine' ? shownJobs.length : availableJobs.length

  return (
    <section aria-labelledby="orders-heading" className="flex flex-col gap-3 px-4 pt-4 pb-10">
      {approved ? <div role="tablist" aria-label={t('Show')} className="grid grid-cols-2 gap-0.5 rounded-full border border-border bg-secondary p-0.5">
        {PILLS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={pill === p.id}
            onClick={() => setPicked(p.id)}
            className={cn(
              'h-9 min-w-0 truncate rounded-full px-2 text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
              pill === p.id ? 'bg-card text-foreground shadow-card' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {p.label}
            {p.id === 'mine' && activeJobs.length > 0 ? <span className="ml-1 tabular-nums">({activeJobs.length})</span> : null}
            {p.id === 'available' && Math.min(newJobs, jobs?.length ?? 0) > 0 ? (
              <span className="ml-1 rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground tabular-nums">
                {Math.min(newJobs, jobs?.length ?? 0)}
              </span>
            ) : null}
          </button>
        ))}
      </div> : (
        <p role="status" className="rounded-xl border border-warning-border bg-warning-soft px-3 py-2 text-sm font-medium text-warning-ink">
          {t('Your rider account is suspended. You can still finish the orders you already have.')}
        </p>
      )}

      {pill === 'available' ? (
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-3 py-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-ink)]">
            <Truck className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">{t('Available for orders')}</p>
            <p className="text-xs text-muted-foreground">
              {rider.isAvailable ? t('Open orders show up below.') : t('Turn this on to see orders.')}
            </p>
          </div>
          <ToggleSwitch checked={rider.isAvailable} onChange={(next) => void setAvailable(next)} aria-label={t('Available for orders')} disabled={toggling} />
        </div>
      ) : null}

      {pill === 'available' && rider.isAvailable && locationError ? (
        <p role="status" className="rounded-xl border border-warning-border bg-warning-soft px-3 py-2 text-sm font-medium text-warning-ink">
          {locationError}
        </p>
      ) : null}

      {pill === 'available' && rider.isAvailable && linkedState === 'gone' && checkedOrder === linkedOrder && !jobsError ? (
        <div role="status" className="rounded-xl border border-warning-border bg-warning-soft px-3 py-2 text-sm text-warning-ink">
          <p className="font-bold">{t('Delivery #{0} is no longer open', linkedOrder)}</p>
          <p>{t('It was taken, cancelled, or is now too far from you.')}</p>
        </div>
      ) : null}

      {pill === 'mine' ? <EarningsLink /> : null}

      <div className="flex min-w-0 items-center justify-between gap-3">
        <h2 id="orders-heading" className="min-w-0 flex-1 truncate text-base font-extrabold">
          {pill === 'mine'
            ? (orderCount === 1 ? t('1 ongoing delivery') : t('{0} ongoing deliveries', orderCount))
            : (orderCount === 1 ? t('1 order') : t('{0} orders', orderCount))}
        </h2>
        {pill === 'available' ? (
          <Select
            items={SORT_OPTIONS}
            value={sort}
            onValueChange={(value) => setSort((value as OrderSort) ?? 'server')}
          >
            <SelectTrigger aria-label={t('Sort orders')} className="h-10 max-w-[58vw] shrink-0 rounded-2xl px-3 text-xs font-medium">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
      </div>

      {pill === 'mine' ? (
        shownJobs.length === 0 ? (
          <EmptyState
            title={activeJobs.length > 0 ? t('No ongoing delivery matches your filter') : query ? t('No ongoing delivery matches your search') : t('No ongoing delivery')}
            hint={activeJobs.length > 0 ? t('Choose All to see every delivery.') : t('Take one from Available.')}
          />
        ) : (
          <div className="flex flex-col gap-3 pb-4" aria-label={t('Your active orders')}>
            {shownJobs.map((job) => (
              <RiderActiveOrder key={`${job.kind}-${job.id}`} job={job} onChanged={async () => { await mutateActive(); await mutateJobs() }} />
            ))}
          </div>
        )
      ) : rider.isAvailable ? (
        availableJobs.length === 0 ? (
          <EmptyState
            title={filtering && openJobs.length > 0 ? t('No orders match your filters') : t('No open orders right now')}
            hint={filtering && openJobs.length > 0
              ? t('Clear the payment filter or change your search.')
              : t('New ones appear here automatically.')}
          />
        ) : (
          <ul className="flex flex-col gap-3 pb-4" aria-label={t('Available orders')}>
            {availableJobs.map((job) => (
              <RiderJobCard key={`${job.kind}-${job.id}`} job={job} onAccept={accept} />
            ))}
          </ul>
        )
      ) : (
        <p className="rounded-2xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
          {t('Turn on Available for orders to see open orders.')}
        </p>
      )}
    </section>
  )
}

/** This month's delivery fees; the finished deliveries themselves are in the ledger. */
function EarningsLink() {
  const { data } = useEarnings(presetToDayRange('THIS_MONTH'))
  return (
    <Link to="/profile/earnings?kind=DELIVERY" className="flex min-h-11 items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <span className="min-w-0 truncate">{data ? <><strong className="tabular-nums text-success-ink">{formatPeso(totalsOf(data.kinds, 'DELIVERY').kept)}</strong>{' '}{t('this month')}</> : t('Your deliveries')}</span>
      <span className="flex shrink-0 items-center gap-1 font-semibold">{t('See earnings')}{' '}<ChevronRight className="size-4" aria-hidden="true" /></span>
    </Link>
  )
}

function EmptyState({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
      <SearchX className="size-8 text-muted-foreground" aria-hidden="true" />
      <p className="font-semibold">{title}</p>
      <p className="text-sm text-muted-foreground">{hint}</p>
    </div>
  )
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'h-9 shrink-0 rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        active ? 'border-foreground bg-foreground text-background shadow-card' : 'border-border bg-card text-muted-foreground hover:border-border-strong hover:text-foreground',
      )}
    >
      {children}
    </button>
  )
}
