import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { DatePicker } from '@/components/ui/date-picker'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAdminProperties, useAdminStays } from '@/hooks/use-admin-api'
import { formatPeso, PAYMENT_LABELS, STAY_STATUS_LABELS } from '@/lib/format'
import type { AdminStaySearchParams, StayStatus } from '@/types'
import { AdminFiltersSheet } from './AdminFiltersSheet'
import { EmptyState, Loading, Pagination, StatusPill, useDebouncedValue } from './admin-shared'

const PAGE_SIZE = 20
type StatusFilter = 'ALL' | StayStatus
const NO_FILTERS = { status: 'ALL' as StatusFilter, propertyId: 'ALL', from: '', to: '' }

/** Read-only list of stay bookings, filtered by search, status, property and check-in date range. */
export function AdminStaysTab() {
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState(NO_FILTERS)
  const [draft, setDraft] = useState(NO_FILTERS)
  const { status, propertyId, from, to } = filters
  const [page, setPage] = useState(0)
  const { data: propertyPage } = useAdminProperties({ size: 50 }) // shortcut: backend caps at 50, so the picker shows the first 50 properties; add search-as-you-type if there are more
  const properties = propertyPage?.content ?? []
  const debouncedQuery = useDebouncedValue(query)
  const params = useMemo<AdminStaySearchParams>(() => ({
    q: debouncedQuery.trim() || undefined,
    status: status === 'ALL' ? undefined : status,
    propertyId: propertyId === 'ALL' ? undefined : Number(propertyId),
    from: from || undefined,
    to: to || undefined,
    page,
    size: PAGE_SIZE,
  }), [debouncedQuery, status, propertyId, from, to, page])
  const { data, error, isLoading, mutate } = useAdminStays(params)

  const rows = data?.content ?? []

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 px-4 pt-4">
        <div className="relative min-w-0">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={query}
            onChange={(event) => { setQuery(event.target.value); setPage(0) }}
            placeholder="Search property, guest or owner"
            aria-label="Search stays"
            className="h-11 pl-8"
          />
        </div>
        <AdminFiltersSheet
          activeCount={Number(status !== 'ALL') + Number(propertyId !== 'ALL') + Number(Boolean(from || to))}
          onOpen={() => setDraft({ status, propertyId, from, to })}
          onReset={() => setDraft(NO_FILTERS)}
          onApply={() => { setFilters(draft); setPage(0) }}
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label>Status</Label>
              <Select value={draft.status} onValueChange={(value) => setDraft({ ...draft, status: (value as StatusFilter) ?? 'ALL' })}>
                <SelectTrigger aria-label="Stay status" className="h-11 w-full">
                  <SelectValue>{draft.status === 'ALL' ? 'All stays' : STAY_STATUS_LABELS[draft.status]}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All stays</SelectItem>
                  {(Object.keys(STAY_STATUS_LABELS) as StayStatus[]).map((item) => (
                    <SelectItem key={item} value={item}>{STAY_STATUS_LABELS[item]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label>Property</Label>
              <Select value={draft.propertyId} onValueChange={(value) => setDraft({ ...draft, propertyId: value ?? 'ALL' })}>
                <SelectTrigger aria-label="Property" className="h-11 w-full">
                  <SelectValue>{properties.find((item) => String(item.id) === draft.propertyId)?.name ?? 'All properties'}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All properties</SelectItem>
                  {properties.map((item) => <SelectItem key={item.id} value={String(item.id)}>{item.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label>Check-in dates</Label>
              <div className="grid grid-cols-2 gap-2">
                <DatePicker value={draft.from} max={draft.to || undefined} aria-label="Check-in from" placeholder="From" className="h-11" onChange={(next) => setDraft({ ...draft, from: next })} />
                <DatePicker value={draft.to} min={draft.from || undefined} aria-label="Check-in to" placeholder="To" className="h-11" onChange={(next) => setDraft({ ...draft, to: next })} />
              </div>
            </div>
          </div>
        </AdminFiltersSheet>
      </div>

      {isLoading && !data ? (
        <Loading label="Loading stays" />
      ) : error ? (
        <EmptyState title="Could not load stays" body={error instanceof Error ? error.message : 'Please try again in a moment.'} onRetry={() => void mutate()} />
      ) : rows.length === 0 ? (
        <EmptyState title="No stays found" body="Try adjusting your search or filters." />
      ) : (
        <ul className="flex flex-col gap-3 px-4">
          {rows.map((stay) => (
            <li key={stay.id} className="min-w-0 space-y-2 rounded-2xl border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="break-words text-sm font-bold">
                    {stay.propertyName}
                  </h2>
                  <p className="text-xs text-muted-foreground">{stay.roomTypeName} × {stay.quantity}</p>
                </div>
                <StatusPill
                  label={STAY_STATUS_LABELS[stay.status]}
                  tone={stay.status === 'COMPLETED' ? 'green' : stay.status === 'CANCELLED' || stay.status === 'NO_SHOW' ? 'red' : 'blue'}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {stay.checkIn} to {stay.checkOut} · {formatPeso(stay.totalPrice)} · {PAYMENT_LABELS[stay.paymentMethod] ?? stay.paymentMethod}
              </p>
              <p className="break-all text-xs text-muted-foreground">
                Guest: {stay.guestName || `User #${stay.guestId}`} · Owner: {stay.ownerName || `User #${stay.ownerId}`}
              </p>
              {stay.downpaymentAmount > 0 ? (
                <p className="break-words text-xs text-muted-foreground">
                  Downpayment {formatPeso(stay.downpaymentAmount)}: {stay.paymentConfirmedAt ? 'host confirmed' : stay.paymentReference ? 'sent, host has not confirmed' : 'not sent'}
                  {stay.paymentReference ? ` · ref ${stay.paymentReference}` : ''}
                  {stay.downpaymentRefund ? ` · host must return ${formatPeso(stay.downpaymentRefund)}` : ''}
                  {` · host GCash name: ${stay.ownerGcashName ?? 'none'}`}
                  {stay.paymentProofUrl ? <a href={stay.paymentProofUrl} target="_blank" rel="noreferrer" className="flex min-h-11 items-center font-semibold text-[var(--accent-ink)] underline">See screenshot</a> : null}
                </p>
              ) : null}
              {stay.cancelReason ? (
                <p className="text-xs text-muted-foreground italic">
                  {stay.cancelledByOwner ? 'Cancelled by the owner' : 'Cancelled'}: {stay.cancelReason}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <Pagination
        page={data?.number ?? page}
        totalPages={data?.totalPages ?? 1}
        totalElements={data?.totalElements ?? 0}
        onPageChange={setPage}
      />
    </div>
  )
}
