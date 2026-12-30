import { t } from '@/lib/t'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { BrandLoader } from '@/components/brand-loader'
import { GigsterDetailSheet } from '@/components/gigster/gigster-detail-sheet'
import { InviteGigsterModal } from '@/components/gigster/invite-gigster-modal'
import { PageHeader } from '@/components/layout/app-shell'
import { SaveButton, ShareButton } from '@/components/listing-actions'
import { Button } from '@/components/ui/button'
import { useGigster } from '@/hooks/use-api'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useAuth } from '@/lib/auth'
import { ApiError } from '@/services/token'

const LIST = '/explore?tab=gigsters'

/** One gigster by a shared link, open to people who are not logged in. */
export function GigsterPage() {
  const gigsterId = Number(useParams().id)
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data: gigster, error, isLoading, mutate } = useGigster(gigsterId)
  const [inviting, setInviting] = useState(false)
  useDocumentTitle(gigster?.fullName ?? t('Gigster'))
  const gone = !error || (error instanceof ApiError && error.status === 404)

  if (isLoading) return <div className="flex flex-1 items-center justify-center" role="status"><BrandLoader /><span className="sr-only">{t('Loading')}</span></div>
  // A blocked or closed profile must not stay on screen from an earlier visit.
  if (!gigster || (error && gone)) {
    return (
      <>
        <PageHeader title={t('Gigster')} backTo={LIST} />
        <div className="flex flex-col gap-3 p-4">
          <p role="alert" className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{gone ? t('This profile is not available.') : error.message}</p>
          {gone
            ? <Button className="h-11" onClick={() => void navigate(LIST)}>{t('See all gigsters')}</Button>
            : <Button className="h-11" onClick={() => void mutate()}>{t('Try again')}</Button>}
        </div>
      </>
    )
  }
  return (
    <>
      <PageHeader title={gigster.fullName} backTo={LIST} action={<><SaveButton kind="GIGSTER" id={gigster.id} name={gigster.fullName} ownerId={gigster.id} /><ShareButton path={`/gigsters/${gigster.id}`} name={gigster.fullName} /></>} />
      <GigsterDetailSheet page gigster={gigster} preview={user?.id === gigster.id} onClose={() => void navigate(LIST, { replace: true })} onInvite={user ? () => setInviting(true) : undefined} />
      {inviting ? <InviteGigsterModal gigster={gigster} onClose={() => setInviting(false)} /> : null}
    </>
  )
}
