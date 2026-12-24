import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'

/** One record on a phone. With `onOpen` the whole row opens it; `action` stays its own button. */
export function AdminRow({ title, status, lines, action, onOpen }: {
  title: string
  status: ReactNode
  lines: ReactNode[]
  action?: ReactNode
  onOpen?: () => void
}) {
  return (
    <li className="relative flex min-w-0 flex-col gap-2 rounded-2xl border border-border bg-card p-4">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <h2 className="min-w-0 text-[15px] leading-snug font-bold break-words">
          {onOpen ? (
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={onOpen}
              className="text-left outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
            >
              {title}
            </button>
          ) : title}
        </h2>
        <span className="flex shrink-0 items-center gap-1">
          {status}
          {onOpen ? <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" /> : null}
        </span>
      </div>
      <div className="flex min-w-0 flex-col gap-1 text-sm text-muted-foreground">
        {lines.map((line, index) => line ? <div key={index} className="min-w-0 [overflow-wrap:anywhere]">{line}</div> : null)}
      </div>
      {action ? <div className="relative flex flex-wrap gap-2 pt-1">{action}</div> : null}
    </li>
  )
}
