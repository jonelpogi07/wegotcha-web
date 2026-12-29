import { useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useSWRConfig } from 'swr'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { usePartnerRiders } from '@/hooks/use-admin-api'
import { Input } from '@/components/ui/input'
import { type ArrivalKind } from '@/lib/arrival-code'
import { api } from '@/services/api'
import { cn } from '@/lib/utils'
import type { PartnerRiderDTO, PartnerRiderStatus, RiderModerationRequest } from '@/types'
import { EmptyState, Loading, Pagination, StatusPill } from './admin-shared'

const STATUS_FILTERS: { value: 'ALL' | PartnerRiderStatus; label: string }[] = [
  { value: 'PENDING_ADMIN', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'SUSPENDED', label: 'Suspended' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'ALL', label: 'All' },
]

const STATUS_TONE: Record<PartnerRiderStatus, 'gray' | 'green' | 'blue' | 'amber' | 'red'> = {
  PENDING_ADMIN: 'amber',
  APPROVED: 'green',
  REJECTED: 'red',
  SUSPENDED: 'red',
}

const STATUS_LABEL: Record<PartnerRiderStatus, string> = {
  PENDING_ADMIN: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  SUSPENDED: 'Suspended',
}

const VEHICLE_LABEL: Record<string, string> = {
  MOTORCYCLE: 'Motorcycle',
  BICYCLE: 'Bicycle',
  E_BIKE: 'E-bike',
  OTHER: 'Other',
}

const ACTION_DONE: Record<RiderModerationRequest['action'], string> = {
  APPROVE: 'Rider approved',
  REJECT: 'Rider rejected',
  SUSPEND: 'Rider suspended',
  REINSTATE: 'Rider reinstated',
}

type PendingAction = { rider: PartnerRiderDTO; action: RiderModerationRequest['action'] }

/** Partner Rider applications and moderation, plus the PIN lookup. */
export function AdminPartnerRidersTab() {
  const [status, setStatus] = useState<'ALL' | PartnerRiderStatus>('PENDING_ADMIN')
  const [page, setPage] = useState(0)
  const { mutate: refreshCount } = useSWRConfig()
  const { data, error, isLoading, mutate } = usePartnerRiders(status === 'ALL' ? undefined : status, page)
  const [pending, setPending] = useState<PendingAction | null>(null)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  const riders = data?.content ?? []
  async function moderate(rider: PartnerRiderDTO, action: RiderModerationRequest['action'], reason?: string) {
    setSaving(true)
    try {
      await api.admin.moderatePartnerRider(rider.id, { action, note: reason })
      toast.success(ACTION_DONE[action])
      setPending(null)
      setNote('')
      await mutate()
      void refreshCount('/admin/overview')
    } catch (cause) {
      toast.error('Could not update the rider', { description: cause instanceof Error ? cause.message : 'Please try again.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <section className="flex flex-col gap-3" aria-label="Partner Rider applications">
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              aria-pressed={status === filter.value}
              onClick={() => {
                setStatus(filter.value)
                setPage(0)
              }}
              className={cn(
                'h-11 shrink-0 rounded-full border px-4 text-[13px] font-semibold',
                status === filter.value ? 'border-foreground bg-foreground text-background' : 'border-border bg-card text-muted-foreground',
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {isLoading ? <Loading label="Loading riders" /> : null}
        {error && !data ? <EmptyState title="Could not load riders" body="Check your connection and try again." onRetry={() => void mutate()} /> : null}
        {!isLoading && !error && riders.length === 0 ? <EmptyState title="No riders here" body="Applications show up in Pending." /> : null}

        <ul className="flex flex-col gap-3">
          {riders.map((rider) => (
            <li key={rider.id} className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{rider.userName}</p>
                  <p className="text-xs text-muted-foreground">
                    {VEHICLE_LABEL[rider.vehicleType] ?? rider.vehicleType}
                    {rider.plateNumber ? ` · ${rider.plateNumber}` : ''}
                    {rider.isAvailable ? ' · Available' : ''}
                  </p>
                </div>
                <StatusPill label={STATUS_LABEL[rider.status]} tone={STATUS_TONE[rider.status]} />
              </div>

              <div className="flex flex-wrap gap-2">
                {rider.gcashQrUrl ? (
                  <a href={rider.gcashQrUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-sm font-semibold text-[var(--accent-ink)] underline">
                    GCash QR
                  </a>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground">
                GCash: {rider.gcashAccountName ?? '—'} · {rider.gcashNumber ?? '—'}
              </p>
              {rider.adminNote ? <p className="text-xs text-muted-foreground">Note: {rider.adminNote}</p> : null}

              <div className="flex flex-wrap gap-2">
                {rider.status === 'PENDING_ADMIN' ? (
                  <>
                    <Button size="sm" className="font-bold" disabled={saving} onClick={() => void moderate(rider, 'APPROVE')}>Approve</Button>
                    <Button size="sm" variant="destructive" disabled={saving} onClick={() => { setPending({ rider, action: 'REJECT' }); setNote('') }}>Reject</Button>
                  </>
                ) : null}
                {rider.status === 'APPROVED' ? (
                  <Button size="sm" variant="destructive" disabled={saving} onClick={() => { setPending({ rider, action: 'SUSPEND' }); setNote('') }}>Suspend</Button>
                ) : null}
                {rider.status === 'SUSPENDED' ? (
                  <Button size="sm" variant="outline" disabled={saving} onClick={() => void moderate(rider, 'REINSTATE')}>Reinstate</Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>

        {data ? (
          <Pagination page={page} totalPages={data.totalPages} totalElements={data.totalElements} onPageChange={setPage} />
        ) : null}
      </section>

      <CodeLookup />

      <Dialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{pending?.action === 'REJECT' ? 'Reject this rider?' : 'Suspend this rider?'}</DialogTitle>
            <DialogDescription>The rider sees your note. Unpaid orders they hold are released.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="rider-moderation-note">Note</Label>
            <Textarea id="rider-moderation-note" value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} className="min-h-20" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)}>Cancel</Button>
            <Button
              variant="destructiveSolid"
              disabled={!note.trim() || saving}
              onClick={() => pending && void moderate(pending.rider, pending.action, note.trim())}
            >
              {saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
              {pending?.action === 'REJECT' ? 'Reject rider' : 'Suspend rider'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

const LOOKUP_KINDS: { value: ArrivalKind; label: string }[] = [
  { value: 'GIG', label: 'Gig or booking' },
  { value: 'PICKUP', label: 'Order pickup' },
  { value: 'DELIVERY', label: 'Order delivery' },
  { value: 'STAY', label: 'Stay check-in' },
]

/** For a dead or lost phone: check who is calling first, then read them the PIN. */
function CodeLookup() {
  const [kind, setKind] = useState<ArrivalKind>('DELIVERY')
  const [id, setId] = useState('')
  const [result, setResult] = useState('')

  async function find(event: FormEvent) {
    event.preventDefault()
    try {
      setResult(`PIN ${(await api.arrivalCodes.show(kind, Number(id))).pin}`)
    } catch (e) {
      setResult(e instanceof Error ? e.message : 'Please try again.')
    }
  }

  return (
    <section className="flex flex-col gap-3" aria-label="Find a PIN">
      <h2 className="text-sm font-bold">Find a PIN (phone dead or lost)</h2>
      <form onSubmit={(event) => void find(event)} className="flex flex-wrap items-center gap-2">
        <Select value={kind} onValueChange={(next) => { if (next) { setKind(next); setResult('') } }}>
          <SelectTrigger aria-label="Type" className="w-40 data-[size=default]:h-10"><SelectValue>{LOOKUP_KINDS.find((k) => k.value === kind)?.label}</SelectValue></SelectTrigger>
          <SelectContent>
            {LOOKUP_KINDS.map((k) => <SelectItem key={k.value} value={k.value}>{k.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input aria-label="Number" inputMode="numeric" placeholder="Number" value={id} onChange={(e) => { setId(e.target.value.replace(/\D/g, '')); setResult('') }} className="h-10 w-28" />
        <Button type="submit" className="h-10" disabled={!id}>Show PIN</Button>
        <p role="status" className="text-sm font-bold">{result}</p>
      </form>
    </section>
  )
}
