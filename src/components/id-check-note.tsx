import { t } from '@/lib/t'
import { Link } from 'react-router'
import { IdCard } from 'lucide-react'
import { useMyIdCheck } from '@/hooks/use-api'

/** Shown where earning starts, until an admin approves the person's ID. */
export function IdCheckNote() {
  const { data } = useMyIdCheck()
  if (!data || data.status === 'APPROVED') return null
  const waiting = data.status === 'PENDING'
  return (
    <Link to="/verify-id" className="flex items-center gap-3 rounded-2xl border border-warning-border bg-warning-soft p-3">
      <IdCard className="size-5 shrink-0" aria-hidden="true" />
      <span className="min-w-0">
        <span className="block text-sm font-bold">{waiting ? t('Your ID is waiting for review') : t('Verify your ID to start earning')}</span>
        <span className="block text-xs">
          {waiting ? t('Usually reviewed within 24 hours. You can still book and order.') : t('Send your ID and a selfie once. It takes about 2 minutes.')}
        </span>
      </span>
    </Link>
  )
}
