import type { ElementType } from 'react'
import { BarChart3, ClipboardList, ListChecks, Settings, Store, UserRound, Users } from 'lucide-react'
import { Link } from 'react-router'
import { useAdminOverview } from '@/hooks/use-admin-api'
import { adminHref, SECTIONS, sectionOf, type AdminTab } from '@/lib/admin-nav'
import { todoRows } from '@/lib/admin-todo'
import { cn } from '@/lib/utils'

const ICONS: Record<string, ElementType> = { todo: ListChecks, numbers: BarChart3, activity: ClipboardList, people: Users, listings: Store }

const SIDE_LINK = 'hidden min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring md:flex'

/** The five sections: a bottom bar on a phone, a side menu from 768 px. */
export function AdminNav({ tab }: { tab: AdminTab }) {
  const { data } = useAdminOverview(tab === 'todo')
  const waiting = data ? todoRows(data).total : 0
  const current = sectionOf(tab)?.id

  return (
    <nav
      aria-label="Admin"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] sm:absolute md:sticky md:inset-x-auto md:top-0 md:bottom-auto md:flex md:h-[calc(100dvh-3rem)] md:w-56 md:shrink-0 md:flex-col md:self-start md:border-t-0 md:border-r md:p-3"
    >
      <p className="hidden px-3 pt-2 pb-4 text-base font-extrabold md:block">wegotcha Admin</p>
      <ul className="grid grid-cols-5 md:flex md:flex-col md:gap-1">
        {SECTIONS.map((section) => {
          const Icon = ICONS[section.id]
          const active = section.id === current
          return (
            <li key={section.id} className="min-w-0">
              <Link
                to={adminHref(section.tabs[0].id)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold text-muted-foreground outline-none transition-colors focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                  'md:h-11 md:flex-row md:justify-start md:gap-3 md:rounded-xl md:px-3 md:text-sm md:hover:bg-muted md:hover:text-foreground',
                  active && 'text-[var(--accent-ink)] md:bg-primary-soft md:text-[var(--accent-ink)] md:hover:bg-primary-soft md:hover:text-[var(--accent-ink)]',
                )}
              >
                <span className={cn('relative flex h-7 w-12 items-center justify-center rounded-full md:w-5', active && 'bg-primary-soft md:bg-transparent')}>
                  <Icon className="size-5" strokeWidth={active ? 2.4 : 2} aria-hidden="true" />
                  {section.id === 'todo' && waiting > 0 ? <Badge count={waiting} className="absolute -top-1 -right-2.5 md:hidden" /> : null}
                </span>
                {section.label}
                {section.id === 'todo' && waiting > 0 ? (
                  <>
                    <Badge count={waiting} className="ml-auto hidden md:flex" />
                    <span className="sr-only">, {waiting} waiting</span>
                  </>
                ) : null}
              </Link>
            </li>
          )
        })}
      </ul>
      <Link to={adminHref('settings')} aria-current={tab === 'settings' ? 'page' : undefined} className={cn(SIDE_LINK, 'mt-auto', tab === 'settings' && 'bg-primary-soft text-[var(--accent-ink)]')}>
        <Settings className="size-5" aria-hidden="true" />Settings
      </Link>
      <Link to="/profile" className={SIDE_LINK}><UserRound className="size-5" aria-hidden="true" />Profile</Link>
    </nav>
  )
}

function Badge({ count, className }: { count: number; className: string }) {
  return (
    <span aria-hidden="true" className={cn('flex h-5 min-w-5 items-center justify-center rounded-full bg-foreground px-1.5 text-xs font-bold text-background tabular-nums', className)}>
      {count > 99 ? '99+' : count}
    </span>
  )
}
