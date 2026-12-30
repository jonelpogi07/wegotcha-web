import { t } from '@/lib/t'
import { Link } from 'react-router'
import { useSystemSettings } from '@/hooks/use-system-settings'
import { useAuth } from '@/lib/auth'
import { gigFee } from '@/lib/service-booking'

/** Warns a gigster whose GigCoins cannot pay the completion fee. They can still apply; the server checks again when they are hired. */
export function LowBalanceNote({ price }: { price: number }) {
  const { user } = useAuth()
  const { data: settings } = useSystemSettings()
  const fee = gigFee(price, settings?.gigsterFeePercent)
  if (!user || user.role === 'ADMIN' || user.gigCoins >= fee) return null
  return (
    <Link to="/top-up" className="rounded-xl border border-warning-border bg-warning-soft px-3 py-2 text-sm font-medium text-warning-ink">
      {t('A {0} GigCoin system fee is charged when the gig is completed. You have {1}, which is not enough to pay it. Tap to top up.', fee, user.gigCoins)}
    </Link>
  )
}
