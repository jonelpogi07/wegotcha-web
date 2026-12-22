import { Link } from 'react-router'
import { useSystemSettings } from '@/hooks/use-system-settings'
import { useAuth } from '@/lib/auth'

/** Warns a gigster who cannot be hired yet: the server refuses a hire below the gig fee. */
export function LowBalanceNote() {
  const { user } = useAuth()
  const { data: settings } = useSystemSettings()
  const fee = settings?.gigsterBookingFee ?? 0
  if (!user || user.role === 'ADMIN' || user.gigCoins >= fee) return null
  return (
    <Link to="/top-up" className="rounded-xl border border-warning-border bg-warning-soft px-3 py-2 text-sm font-medium text-warning-ink">
      {`You need ${fee} GigCoins to be hired. You have ${user.gigCoins}. Tap to top up.`}
    </Link>
  )
}
