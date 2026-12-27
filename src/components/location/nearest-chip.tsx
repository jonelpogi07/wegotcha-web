import { MapPin } from 'lucide-react'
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
    <button
      type="button"
      aria-pressed={on}
      onClick={() => {
        if (homeOf(user)) return onChange(!on)
        onChange(true)
        if (!user) return void navigate('/login')
        openHomePinSheet()
      }}
      className={cn(
        'inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
        on ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)]' : 'border-border bg-card text-foreground',
      )}
    >
      <MapPin className="size-3.5" aria-hidden="true" />
      {t('Nearest first')}
    </button>
  )
}
