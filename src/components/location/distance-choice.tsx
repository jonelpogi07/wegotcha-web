import { useNavigate } from 'react-router'
import { openHomePinSheet } from '@/components/home-location-sheet'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth'
import { homeOf, KM_CHOICES } from '@/lib/geo'
import { t } from '@/lib/t'
import { cn } from '@/lib/utils'

/** The distance part of a filter sheet. Distance is measured from the home pin, so without one it asks for it. */
export function DistanceChoice({ value, onChange, onLeave }: { value: number | null; onChange: (km: number | null) => void; onLeave: () => void }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  return (
    <div className="flex min-w-0 flex-col gap-3" role="group" aria-label={t('Distance from home')}>
      <span className="text-sm font-semibold">{t('Distance from home')}</span>
      {homeOf(user) ? (
        <div className="grid grid-cols-4 gap-2">
          {[null, ...KM_CHOICES].map((km) => (
            <button
              key={km ?? 0}
              type="button"
              aria-pressed={value === km}
              onClick={() => onChange(km)}
              className={cn(
                'min-h-11 rounded-xl border px-2 text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                value === km ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)]' : 'border-border bg-card text-foreground',
              )}
            >
              {km == null ? t('Any') : t('{0} km', km)}
            </button>
          ))}
        </div>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">{user ? t('Set your home pin to filter by distance.') : t('Log in and set your home pin to filter by distance.')}</p>
          <Button
            type="button"
            variant="outline"
            className="h-11"
            onClick={() => {
              onLeave()
              if (user) openHomePinSheet()
              else navigate('/login')
            }}
          >
            {user ? t('Set your home pin') : t('Log in')}
          </Button>
        </>
      )}
    </div>
  )
}
