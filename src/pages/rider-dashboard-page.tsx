import { t } from '@/lib/t'
import { Link } from 'react-router'
import { Truck } from 'lucide-react'
import { BrandLoader } from '@/components/brand-loader'
import { buttonVariants } from '@/components/ui/button'
import { IdCheckNote } from '@/components/id-check-note'
import { PageHeader } from '@/components/layout/app-shell'
import { RiderApplyForm } from '@/components/rider/rider-apply-form'
import { useMyPartnerRider } from '@/hooks/use-api'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { canDeliver } from '@/lib/rider-order'
import { cn } from '@/lib/utils'
import type { PartnerRiderStatus } from '@/types'

const STATUS_COPY: Record<PartnerRiderStatus, string> = {
  PENDING_ADMIN: t('Waiting for admin approval. Almost there.'),
  APPROVED: t('Approved Partner Rider.'),
  REJECTED: t('Your application was rejected.'),
  SUSPENDED: t('Your rider account is suspended. You can still finish the orders you already have.'),
}

/** Profile → Partner Rider: apply, see approval status. Approved riders work from Explore → Deliveries. */
export function RiderDashboardPage() {
  const { data: rider, isLoading, error, mutate } = useMyPartnerRider()
  useDocumentTitle(t('Rider Dashboard'))

  if (isLoading && !error) return <div className="flex flex-1 items-center justify-center" role="status"><BrandLoader /></div>

  return (
    <>
      <PageHeader title={t('Rider Dashboard')} backTo="/profile" />
      <main className="flex-1 space-y-4 px-4 py-4">
        <IdCheckNote />
        {!rider ? (
          <>
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-5 text-center">
              <Truck className="size-9 text-[var(--accent-ink)]" aria-hidden="true" />
              <p className="font-bold">{t('Earn by delivering store orders')}</p>
              <p className="text-sm text-muted-foreground">{t('Verify your ID, then apply with your vehicle and GCash. Once admin approves you, open orders appear in Home → Deliveries.')}</p>
            </div>
            <RiderApplyForm onSaved={async () => { await mutate() }} />
          </>
        ) : (
          <>
            <div className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-4">
              <p className="text-sm font-bold">{STATUS_COPY[rider.status]}</p>
              {rider.adminNote ? <p className="text-sm text-muted-foreground">{rider.adminNote}</p> : null}
            </div>
            {canDeliver(rider) ? (
              <Link to="/explore?tab=orders" className={cn(buttonVariants(), 'h-11 w-full font-bold')}>
                <Truck aria-hidden="true" />
                {t('Go to Deliveries')}
              </Link>
            ) : null}
            {rider.status === 'REJECTED' ? <RiderApplyForm rider={rider} onSaved={async () => { await mutate() }} /> : null}
          </>
        )}
      </main>
    </>
  )
}
