import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useIdChecks } from '@/hooks/use-admin-api'
import { ID_TYPE_LABELS, ageOn } from '@/lib/id-check'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'
import type { AdminIdCheckDTO, IdCheckStatus, IdType } from '@/types'
import { EmptyState, Loading, Pagination, StatusPill } from './admin-shared'

const FILTERS: { value: IdCheckStatus; label: string; tone: 'amber' | 'green' | 'red' }[] = [
  { value: 'PENDING', label: 'Pending', tone: 'amber' },
  { value: 'APPROVED', label: 'Approved', tone: 'green' },
  { value: 'REJECTED', label: 'Rejected', tone: 'red' },
]

const REASONS = ['Photo is blurry', 'Your face or the ID is not clear in the selfie', 'Name or birth date does not match the ID', 'The ID looks edited or not real', 'The ID is expired']

/** Free government pages that show the real details of an ID. The other types have none we know of. */
const OFFICIAL_CHECKS: Partial<Record<IdType, { url: string; label: string; how: string }[]>> = {
  NATIONAL_ID: [
    { url: 'https://verify.philsys.gov.ph', label: 'Check a card or paper ID', how: 'Scan the QR code from the photo.' },
    { url: 'https://everify.gov.ph/check', label: 'Check a digital ID', how: 'Scan the QR code from the photo.' },
  ],
  PRC_ID: [{ url: 'https://verification.prc.gov.ph', label: 'Check a PRC ID', how: 'Search the license number and birth date.' }],
}

/** Admins compare the ID with the selfie by hand. Photos are deleted soon after the decision. */
export function AdminIdChecksTab() {
  const [status, setStatus] = useState<IdCheckStatus>('PENDING')
  const [page, setPage] = useState(0)
  const { data, isLoading, mutate } = useIdChecks(status, page)
  const [approving, setApproving] = useState<AdminIdCheckDTO | null>(null)
  const [rejecting, setRejecting] = useState<AdminIdCheckDTO | null>(null)
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const items = data?.content ?? []

  async function decide(run: () => Promise<unknown>, done: string) {
    setSaving(true)
    try {
      await run()
      toast.success(done)
      setApproving(null)
      setRejecting(null)
      await mutate()
    } catch (cause) {
      toast.error('Could not save your decision', { description: cause instanceof Error ? cause.message : 'Please try again.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex gap-2">
        {FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
            aria-pressed={status === filter.value}
            onClick={() => { setStatus(filter.value); setPage(0) }}
            className={cn(
              'h-8 rounded-full border px-3 text-xs font-semibold',
              status === filter.value ? 'border-foreground bg-foreground text-background' : 'border-border bg-card text-muted-foreground',
            )}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {status === 'PENDING' ? (
        <details className="rounded-2xl border border-border bg-card px-4 py-3 text-sm">
          <summary className="cursor-pointer font-semibold">How to spot a fake or edited ID</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
            <li>The face on the ID and in the selfie must be the same person, and the ID in both photos must be the same card.</li>
            <li>The name, number and birth date must match what they typed.</li>
            <li>Look for letters with a different font, size or sharpness, or a flat patch behind the text.</li>
            <li>In the selfie, look for strange fingers around the card, a card with no shadow, or bent text.</li>
            <li>For a National ID or PRC ID, use the official check. It is the strongest proof.</li>
            <li>Not sure? Reject and ask for a new photo, or for a National ID.</li>
          </ul>
        </details>
      ) : null}

      {isLoading ? <Loading label="Loading IDs" /> : null}
      {!isLoading && items.length === 0 ? <EmptyState title="No IDs here" body="New IDs show up in Pending." /> : null}

      <ul className="flex flex-col gap-4">
        {items.map((item) => (
          <li key={item.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-semibold">{item.userName}</p>
                <p className="text-xs text-muted-foreground">User #{item.userId} · {ID_TYPE_LABELS[item.idType]}</p>
              </div>
              <StatusPill label={FILTERS.find((f) => f.value === item.status)!.label} tone={FILTERS.find((f) => f.value === item.status)!.tone} />
            </div>
            {item.status === 'PENDING' ? <PendingDetails item={item} /> : null}
            {item.reason ? <p className="text-sm text-muted-foreground">Reason: {item.reason}</p> : null}
            {item.status === 'PENDING' ? (
              <div className="flex gap-2">
                <Button className="font-bold" disabled={saving} onClick={() => setApproving(item)}>Approve</Button>
                <Button variant="outline" disabled={saving} onClick={() => { setRejecting(item); setReason('') }}>Reject</Button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>

      {data ? <Pagination page={page} totalPages={data.totalPages} totalElements={data.totalElements} onPageChange={setPage} /> : null}

      <ConfirmDialog
        open={approving !== null}
        onOpenChange={(open) => !open && setApproving(null)}
        title={`Approve ${approving?.userName}?`}
        description="They can start earning. The photos are deleted, so you cannot look at them again."
        cancelLabel="Go back"
        confirmLabel="Approve"
        loading={saving}
        onConfirm={() => { if (approving) void decide(() => api.admin.approveIdCheck(approving.id), 'ID approved') }}
      />

      <Dialog open={rejecting !== null} onOpenChange={(open) => !open && setRejecting(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Reject this ID?</DialogTitle>
            <DialogDescription>They see your reason and can send it again. The photos are deleted.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-2">
            {REASONS.map((text) => (
              <button key={text} type="button" onClick={() => setReason(text)} className="rounded-full border border-border px-3 py-1.5 text-left text-xs font-semibold">{text}</button>
            ))}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="id-reject-reason">Reason</Label>
            <Textarea id="id-reject-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} className="min-h-20" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejecting(null)}>Cancel</Button>
            <Button variant="destructive" disabled={!reason.trim() || saving} onClick={() => rejecting && void decide(() => api.admin.rejectIdCheck(rejecting.id, reason.trim()), 'ID rejected')}>
              {saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
              Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function PendingDetails({ item }: { item: AdminIdCheckDTO }) {
  const today = new Date().toLocaleDateString('en-CA')
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <PrivatePhoto id={item.id} photo="id" label="ID" />
        <PrivatePhoto id={item.id} photo="selfie" label="Selfie with ID" />
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-muted-foreground">ID number</dt>
        <dd className="font-semibold break-all">{item.idNumber}</dd>
        <dt className="text-muted-foreground">Birth date</dt>
        <dd className="font-semibold">{item.birthDate} {item.birthDate ? `(${ageOn(item.birthDate, today)} years old)` : ''}</dd>
      </dl>
      {OFFICIAL_CHECKS[item.idType]?.map((check) => (
        <p key={check.url} className="text-sm">
          <a href={check.url} target="_blank" rel="noreferrer" className="font-semibold text-[var(--accent-ink)] underline">{check.label}</a>{' '}
          <span className="text-muted-foreground">{check.how}</span>
        </p>
      ))}
      {item.matches.some((m) => m.sameId) ? null : <p className="text-sm font-semibold text-success-ink">✓ This ID was not used before</p>}
      {item.matches.map((m) => (
        <div key={`${m.userId}-${m.idType}`} className="rounded-xl border border-warning-border bg-warning-soft p-3 text-sm">
          <p className="font-bold">
            ⚠ {m.sameId ? 'Same ID' : 'Same name and birth date'} as {m.accountDeletedAt ? `a deleted account (user #${m.userId})` : `user #${m.userId}, ${m.userName}`}
          </p>
          <p>
            Sent with {ID_TYPE_LABELS[m.idType]}.
            {m.accountDeletedAt ? ` Deleted on ${m.accountDeletedAt.slice(0, 10)}.` : ''}
            {m.banned ? ' That account is suspended.' : ''}
            {m.bonusGiven ? ' Already got the free GigCoins, so they will not get them again.' : ''}
          </p>
        </div>
      ))}
    </>
  )
}

/** Loaded with the admin's login; the photo has no public link. */
function PrivatePhoto({ id, photo, label }: { id: number; photo: 'id' | 'selfie'; label: string }) {
  const [url, setUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current: string | null = null
    let cancelled = false
    api.admin.idCheckPhoto(id, photo).then(
      (blob) => {
        if (cancelled) return
        current = URL.createObjectURL(blob)
        setUrl(current)
      },
      () => { if (!cancelled) setFailed(true) },
    )
    return () => {
      cancelled = true
      if (current) URL.revokeObjectURL(current)
    }
  }, [id, photo, attempt])

  return (
    <figure className="flex flex-col gap-1">
      <figcaption className="text-xs text-muted-foreground">{label}</figcaption>
      {url ? (
        <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={label} className="max-h-96 w-full rounded-xl border border-border object-contain" /></a>
      ) : failed ? (
        <Button variant="outline" size="sm" className="w-fit" onClick={() => { setFailed(false); setAttempt((n) => n + 1) }}>Could not load. Try again</Button>
      ) : (
        <Loading label="Loading photo" />
      )}
    </figure>
  )
}
