import { Link } from 'react-router'
import { useSystemSettings } from '@/hooks/use-system-settings'
import { useAuth } from '@/lib/auth'

/** Warns a gigster whose GigCoins cannot pay the completion fee. They can still apply; the server checks again when they are hired. */
export function LowBalanceNote() {
  const { user } = useAuth()
  const { data: settings } = useSystemSettings()
  const fee = settings?.gigsterBookingFee ?? 0
  if (!user || user.role === 'ADMIN' || user.gigCoins >= fee) return null
  return (
    <Link to="/top-up" className="rounded-xl border border-warning-border bg-warning-soft px-3 py-2 text-sm font-medium text-warning-ink">
      {`A ${fee} GigCoin system fee is charged when the gig is completed. You have ${user.gigCoins}, which is not enough to pay it. Tap to top up.`}
    </Link>
  )
}
