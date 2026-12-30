import { Bookmark, MapPin, type LucideIcon } from 'lucide-react'
import { useNavigate } from 'react-router'
import { openHomePinSheet } from '@/components/home-location-sheet'
import { useAuth } from '@/lib/auth'
import { homeOf } from '@/lib/geo'
import { t } from '@/lib/t'
import { cn } from '@/lib/utils'

/** Turns "Nearest first" on and off. Distance is measured from the home pin, so without one it asks for it. */
export function NearestChip({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  return (
    <ToggleChip
      on={on}
      icon={MapPin}
      label={t('Nearest first')}
      onClick={() => {
        if (homeOf(user)) return onChange(!on)
        onChange(true)
        if (!user) return void navigate('/login')
        openHomePinSheet()
      }}
    />
  )
}

/** Shows only what the viewer saved in this list. */
export function SavedChip({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  if (user?.role === 'ADMIN') return null
  return <ToggleChip on={on} icon={Bookmark} label={t('Saved')} onClick={() => (user ? onChange(!on) : void navigate('/login'))} />
}

/** A small on/off button above a list. */
export function ToggleChip({ on, icon: Icon, label, onClick }: { on: boolean; icon: LucideIcon; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
        on ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)]' : 'border-border bg-card text-foreground',
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {label}
    </button>
  )
}
