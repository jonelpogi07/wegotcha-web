import { useState } from 'react'
import { toast } from 'sonner'
import { useSWRConfig } from 'swr'
import { Button } from '@/components/ui/button'
import { useCrashReports } from '@/hooks/use-admin-api'
import { timeAgo } from '@/lib/format'
import { api } from '@/services/api'
import { EmptyState, Loading, Pagination, StatusPill } from './admin-shared'

/** What broke on people's phones and browsers. Copy one to the developer, then mark it fixed. */
export function AdminCrashesTab() {
  const { mutate: refreshCount } = useSWRConfig()
  const [page, setPage] = useState(0)
  const [saving, setSaving] = useState<number | null>(null)
  const { data, error, isLoading, mutate } = useCrashReports(page)

  async function markFixed(id: number) {
    setSaving(id)
    try {
      await api.admin.clearCrashReport(id)
      toast.success('Marked as fixed', { description: 'It comes back here if it happens again.' })
    } catch (cause) {
      toast.error('Could not mark it as fixed', { description: cause instanceof Error ? cause.message : 'Please try again.' })
    } finally {
      setSaving(null)
      await mutate()
      void refreshCount('/admin/overview')
    }
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <p className="text-sm text-muted-foreground">Problems the app or website hit while people used it. Copy the details to your developer. They are kept for 30 days and never say who it happened to.</p>
      {isLoading ? <Loading label="Loading app problems" /> : null}
      {error && !data ? <Button variant="outline" className="h-11 w-fit" onClick={() => void mutate()}>Could not load. Try again</Button> : null}
      {data?.content.length === 0 ? <EmptyState title="No app problems" body="When the app or website breaks for someone, it shows up here." /> : null}
      <ul className="flex flex-col gap-4">
        {data?.content.map((item) => {
          const details = [item.message, item.place, item.version, item.stack].filter(Boolean).join('\n')
          return (
            <li key={item.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">Last {timeAgo(item.lastSeenAt)}, {item.seenCount} {item.seenCount === 1 ? 'time' : 'times'}</p>
                <StatusPill label={item.source === 'APP' ? 'App' : 'Website'} tone="amber" />
              </div>
              <p className="text-sm font-semibold break-words">{item.message}</p>
              {item.place ? <p className="text-xs break-words text-muted-foreground">Page: {item.place}</p> : null}
              {item.stack ? (
                <details>
                  <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold underline">Show details</summary>
                  <pre className="max-h-60 overflow-auto rounded-lg bg-muted p-3 text-xs break-words whitespace-pre-wrap">{item.stack}</pre>
                </details>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" className="h-11" onClick={() => void navigator.clipboard.writeText(details).then(() => toast.success('Copied'), () => toast.error('Could not copy'))}>Copy</Button>
                <Button variant="outline" className="h-11" disabled={saving !== null} onClick={() => void markFixed(item.id)}>Mark as fixed</Button>
              </div>
            </li>
          )
        })}
      </ul>
      {data ? <Pagination page={page} totalPages={data.totalPages} totalElements={data.totalElements} onPageChange={setPage} /> : null}
    </div>
  )
}
