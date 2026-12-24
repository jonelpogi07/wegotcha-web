import { CheckCircle2, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAdminOverview } from '@/hooks/use-admin-api'
import type { AdminTab } from '@/lib/admin-nav'
import { todoRows } from '@/lib/admin-todo'
import { EmptyState, Loading } from './admin-shared'

/** The first admin screen: only what waits for an admin. */
export function AdminTodoTab({ onOpen }: { onOpen: (tab: AdminTab, show?: string) => void }) {
  const { data, error, mutate } = useAdminOverview(true)
  if (!data) {
    return error
      ? <EmptyState title="Could not load the to-do list" body={error.message} onRetry={() => void mutate()} />
      : <Loading label="Loading the to-do list" />
  }

  const { waiting, clear } = todoRows(data)
  return (
    <div className="flex max-w-2xl flex-col gap-6 p-4">
      {waiting.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <CheckCircle2 className="size-10 text-success-ink" aria-hidden="true" />
          <p className="text-base font-semibold">All done. Nothing is waiting for you.</p>
        </div>
      ) : (
      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        {waiting.map((row) => (
          <li key={row.label}>
            <button
              type="button"
              onClick={() => onOpen(row.tab, row.show)}
              className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left outline-none transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <span className="min-w-0 flex-1 text-[15px] font-semibold">{row.label}</span>
              <span className="min-w-7 rounded-full bg-primary-soft px-2 py-0.5 text-center text-sm font-bold tabular-nums text-[var(--accent-ink)]">{row.count}</span>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      )}
      {clear.length > 0 ? (
        <section className="flex flex-col gap-2" aria-labelledby="todo-clear">
          <h2 id="todo-clear" className="text-sm text-muted-foreground">Nothing waiting here. Open to see past ones.</h2>
          <div className="flex flex-wrap gap-2">
            {clear.map((row) => (
              <Button key={row.name} variant="outline" className="h-11" onClick={() => onOpen(row.tab)}>{row.name}</Button>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}
