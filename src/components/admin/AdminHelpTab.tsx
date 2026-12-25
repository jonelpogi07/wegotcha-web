import { useState } from 'react'
import { toast } from 'sonner'
import { useSWRConfig } from 'swr'
import { Button } from '@/components/ui/button'
import { useHelpRequests } from '@/hooks/use-admin-api'
import { timeAgo } from '@/lib/format'
import { api } from '@/services/api'
import { EmptyState, Loading, Pagination, StatusPill } from './admin-shared'

/** Messages people sent from Ask wegotcha. The admin answers from their own email, then marks it. */
export function AdminHelpTab() {
  const { mutate: refreshCount } = useSWRConfig()
  const [page, setPage] = useState(0)
  const [saving, setSaving] = useState<number | null>(null)
  const { data, error, isLoading, mutate } = useHelpRequests(page)

  async function markAnswered(id: number) {
    setSaving(id)
    try {
      await api.admin.markHelpAnswered(id)
      toast.success('Marked as answered')
    } catch (cause) {
      toast.error('Could not mark it as answered', { description: cause instanceof Error ? cause.message : 'Please try again.' })
    } finally {
      setSaving(null)
      await mutate()
      void refreshCount('/admin/overview')
    }
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <p className="text-sm text-muted-foreground">Answer from your email, to the address in the message. Then tap Mark as answered.</p>
      {isLoading ? <Loading label="Loading help messages" /> : null}
      {error && !data ? <Button variant="outline" className="w-fit" onClick={() => void mutate()}>Could not load. Try again</Button> : null}
      {data?.content.length === 0 ? <EmptyState title="No help messages" body="Questions people send to support show up here." /> : null}
      <ul className="flex flex-col gap-4">
        {data?.content.map((item) => (
          <li key={item.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">{timeAgo(item.createdAt)}</p>
              <StatusPill label={item.readAt ? 'Answered' : 'To answer'} tone={item.readAt ? 'green' : 'amber'} />
            </div>
            <p className="text-sm break-words whitespace-pre-wrap">{item.body}</p>
            {item.readAt ? null : (
              <Button variant="outline" className="h-11 w-full sm:w-fit" disabled={saving !== null} onClick={() => void markAnswered(item.id)}>Mark as answered</Button>
            )}
          </li>
        ))}
      </ul>
      {data ? <Pagination page={page} totalPages={data.totalPages} totalElements={data.totalElements} onPageChange={setPage} /> : null}
    </div>
  )
}
