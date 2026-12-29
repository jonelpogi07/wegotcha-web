import { useCallback, useEffect, useState } from 'react'
import { Loader2, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { api } from '@/services/api'
import { useRefreshAll } from '@/hooks/use-api'
import { AdminRow } from './admin-row'
import { Choices, EmptyState, Loading, Pagination, StatusPill } from './admin-shared'
import { formatManilaDateTime } from '@/lib/date-time'
import { formatPeso } from '@/lib/format'
import type { AdminTopupRequestDTO, TopupStatus } from '@/types'

const STATUSES: { value: TopupStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'PENDING', label: 'Waiting' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
]

function statusTone(status: TopupStatus): 'green' | 'red' | 'amber' {
  return status === 'APPROVED' ? 'green' : status === 'REJECTED' ? 'red' : 'amber'
}

const STATUS_LABELS: Record<TopupStatus, string> = { PENDING: 'Waiting', APPROVED: 'Approved', REJECTED: 'Rejected' }
const when = (value: string | null) => formatManilaDateTime(value, { dateStyle: 'medium', timeStyle: 'short' })

export function AdminTopUpsTab({ waitingOnly }: { waitingOnly: boolean }) {
  const [statusFilter, setStatusFilter] = useState<TopupStatus | 'ALL'>(waitingOnly ? 'PENDING' : 'ALL')
  const [page, setPage] = useState(0)
  const [size] = useState(20)
  const [data, setData] = useState<{ items: AdminTopupRequestDTO[]; total: number }>({ items: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [approveId, setApproveId] = useState<number | null>(null)
  const [rejectId, setRejectId] = useState<number | null>(null)
  const [rejectNote, setRejectNote] = useState('')
  const closeRejectDialog = () => {
    setRejectNote('')
    setRejectId(null)
  }
  const refreshAll = useRefreshAll()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const response = await api.admin.topups({
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        page,
        size,
      })
      setData({ items: response.content, total: response.totalElements })
      setFailed(false)
    } catch (cause) {
      setFailed(true)
      toast.error('Could not load top-up requests', {
        description: cause instanceof Error ? cause.message : 'Please try again.',
      })
    } finally {
      setLoading(false)
    }
  }, [statusFilter, page, size])

  useEffect(() => { load() }, [load])

  async function handleApprove(id: number) {
    setApproveId(id)
    try {
      await api.admin.approveTopup(id)
      toast.success('Top-up approved')
      await load()
      await refreshAll()
    } catch (cause) {
      toast.error('Could not approve top-up', {
        description: cause instanceof Error ? cause.message : 'Please try again.',
      })
    } finally {
      setApproveId(null)
    }
  }

  async function handleReject(id: number) {
    setRejectId(id)
    try {
      await api.admin.rejectTopup(id, { note: rejectNote.trim() || undefined })
      toast.success('Top-up rejected')
      setRejectNote('')
      await load()
      await refreshAll()
    } catch (cause) {
      toast.error('Could not reject top-up', {
        description: cause instanceof Error ? cause.message : 'Please try again.',
      })
    } finally {
      setRejectId(null)
    }
  }

  async function copyReference(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      toast.success('Reference copied')
    } catch {
      toast.error('Could not copy. Select the text and copy it by hand.')
    }
  }

  const decide = (t: AdminTopupRequestDTO) => (
    <>
      <Button className="h-11 min-w-24" onClick={() => handleApprove(t.id)} disabled={approveId === t.id}>
        {approveId === t.id ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : 'Approve'}
      </Button>
      <Button variant="destructive" className="h-11 min-w-24" onClick={() => setRejectId(t.id)} disabled={rejectId === t.id}>Reject</Button>
    </>
  )

  return (
    <div className="flex flex-col gap-4 p-4">
      <Choices label="Status" value={statusFilter} options={STATUSES} onChange={(value) => { setStatusFilter(value); setPage(0) }} />

      {loading && data.items.length === 0 ? <Loading label="Loading top-ups" /> : failed ? (
        <EmptyState title="Could not load top-ups" onRetry={() => void load()} />
      ) : data.items.length === 0 ? (
        <EmptyState title={statusFilter === 'PENDING' ? 'Nothing to check' : 'No top-ups here'} body="Requests show up here after someone pays and sends a reference number." />
      ) : (
        <>
          <ul className="flex flex-col gap-3 lg:hidden">
            {data.items.map((t) => (
              <AdminRow
                key={t.id}
                title={t.userName ?? `User #${t.userId}`}
                status={<StatusPill label={STATUS_LABELS[t.status]} tone={statusTone(t.status)} />}
                lines={[
                  <span className="font-semibold text-foreground">{formatPeso(t.amountPhp)} for {t.gigcoinsAmount} GigCoin{t.gigcoinsAmount === 1 ? '' : 's'}</span>,
                  <span className="flex items-center justify-between gap-2">
                    <span className="min-w-0">Reference {t.referenceNumber}</span>
                    <Button variant="outline" className="h-11" aria-label="Copy reference number" onClick={() => void copyReference(t.referenceNumber)}><Copy aria-hidden="true" />Copy</Button>
                  </span>,
                  t.proofUrl ? <a href={t.proofUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-[var(--accent-ink)] underline underline-offset-2">View receipt</a> : 'No receipt sent',
                  [t.userEmail, t.userPhone].filter(Boolean).join(' · '),
                  when(t.createdAt),
                  t.reviewedAt && t.reviewedByName ? `Reviewed ${when(t.reviewedAt)} by ${t.reviewedByName}` : null,
                  t.adminNote ? `Note: ${t.adminNote}` : null,
                ]}
                action={t.status === 'PENDING' ? decide(t) : null}
              />
            ))}
          </ul>
            <div className="hidden overflow-x-auto rounded-2xl border border-border bg-card lg:block">
              <table className="w-full text-sm divide-y divide-border">
                <thead>
                  <tr className="text-xs text-muted-foreground">
                    <th className="text-left p-3">User</th>
                    <th className="text-right p-3 pr-4">Amount</th>
                    <th className="text-left p-3">Reference Number</th>
                    <th className="text-left p-3">Proof</th>
                    <th className="text-center p-3">Status</th>
                    <th className="text-left p-3">Created</th>
                    <th className="text-right p-3 pr-4">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((t) => (
                    <tr key={t.id} className="hover:bg-muted/50">
                      <td className="p-3">
                        <div className="font-medium truncate max-w-[140px]">{t.userName ?? `User #${t.userId}`}</div>
                        <div className="text-xs text-muted-foreground truncate max-w-[140px]">{t.userEmail ?? ''}</div>
                        {t.userPhone && (
                          <div className="text-xs text-muted-foreground truncate max-w-[140px]">{t.userPhone}</div>
                        )}
                      </td>
                      <td className="text-right p-3 pr-4">
                        <div className="font-semibold">{t.gigcoinsAmount} GigCoin{t.gigcoinsAmount === 1 ? '' : 's'}</div>
                        <div className="text-xs text-muted-foreground">{formatPeso(t.amountPhp)}</div>
                      </td>
                      <td className="p-3">
                        <div className="text-xs font-medium truncate max-w-[160px]" title={t.referenceNumber}>{t.referenceNumber}</div>
                      </td>
                      <td className="p-3">
                        {t.proofUrl ? (
                          <a href={t.proofUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold underline text-[var(--accent-ink)]">
                            View receipt
                          </a>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">—</span>
                        )}
                      </td>
                      <td className="text-center p-3">
                        <StatusPill label={STATUS_LABELS[t.status]} tone={statusTone(t.status)} />
                      </td>
                      <td className="text-left p-3">
                        <div className="text-xs text-muted-foreground">
                          {when(t.createdAt)}
                        </div>
                        {t.reviewedAt && t.reviewedByName && (
                          <div className="text-xs text-muted-foreground">
                            Reviewed {when(t.reviewedAt)} by {t.reviewedByName}
                          </div>
                        )}
                      </td>
                      <td className="text-right p-3 pr-4">
                        {t.status === 'PENDING' ? <div className="flex justify-end gap-2">{decide(t)}</div> : (
                          <span className="text-xs text-muted-foreground">{t.status === 'APPROVED' ? 'Credited' : 'Balance untouched'}</span>
                        )}
                        {t.adminNote && (
                          <div className="mt-1 text-xs text-muted-foreground italic truncate max-w-[180px]" title={t.adminNote}>{t.adminNote}</div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={page}
              totalPages={Math.max(1, Math.ceil(data.total / size))}
              totalElements={data.total}
              onPageChange={setPage}
            />
        </>
      )}

      <Dialog open={rejectId != null} onOpenChange={(open) => { if (!open) closeRejectDialog() } }>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Reject Top-Up Request</DialogTitle>
            <DialogDescription>
              Rejecting returns no GigCoins to the user. Optionally record a reason visible to the user.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="reject-note">Rejection Note (optional)</Label>
              <Textarea
                id="reject-note"
                value={rejectNote}
                onChange={(event) => setRejectNote(event.target.value)}
                placeholder="Why is this top-up request being rejected?"
                className="min-h-20"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="h-10" onClick={() => setRejectId(null)}>
              Cancel
            </Button>
            <Button className="h-10 font-bold" variant="destructiveSolid" onClick={() => void handleReject(rejectId!)} disabled={rejectId === null}>
              {rejectId === null ? <Loader2 className="animate-spin size-3.5 mr-2" aria-hidden="true" /> : null}
              Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}