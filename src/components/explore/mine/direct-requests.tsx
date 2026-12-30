import { t } from '@/lib/t'
import { isServiceBookingOfMe } from '@/lib/explore-pills'
import { useState } from 'react'
import { toast } from 'sonner'
import { CheckCircle2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { WorkDirections } from '@/components/location/work-directions'
import { gigPlace } from '@/lib/geo'
import { CodeButton } from '@/components/arrival-code'
import { ApplicationStatusBadge } from '@/components/badges'
import { useMyApplications, useProviderBookings, useRefreshAll } from '@/hooks/use-api'
import { canChat, contactShared } from '@/lib/application-access'
import { formatPeso, timeAgo } from '@/lib/format'
import { awaitingArrival, shownStatus } from '@/lib/service-booking'
import { api } from '@/services/api'
import type { ApplicationDTO } from '@/types'
import { BookingSummary, ContactRow } from '@/components/explore/mine/booking-card-parts'
import { Loading, Empty } from '@/components/explore/mine/shared'
import { celebrate, done } from '@/lib/done'
import { BusyIcon } from '@/components/done'

/** staff: the caller helps run this provider, so read its bookings instead of their own. */
export function DirectRequests({ providerId, staff = false }: { providerId: number; staff?: boolean }) {
  const mine = useMyApplications()
  const theirs = useProviderBookings(staff ? providerId : null)
  const { isLoading, error } = staff ? theirs : mine
  const refreshAll = useRefreshAll()
  const [responding, setResponding] = useState<{ id: number; accept: boolean } | null>(null)
  const [completing, setCompleting] = useState(false)
  const requests = staff ? theirs.data ?? [] : (mine.data?.content ?? []).filter((application) => isServiceBookingOfMe(application, providerId))

  async function respond(application: ApplicationDTO, accept: boolean) {
    setResponding({ id: application.id, accept })
    try {
      await api.applications.respondToInvitation(application.id, accept)
      await done(accept ? t('Service request accepted') : t('Service request declined'), { gone: !accept })
      await refreshAll()
    } catch (error) {
      toast.error(accept ? t('Could not accept request') : t('Could not decline request'), {
        description: error instanceof Error ? error.message : t('Please try again.'),
      })
    } finally {
      setResponding(null)
    }
  }

  async function complete(jobId: number) {
    setCompleting(true)
    try {
      await api.jobs.complete(jobId)
      await celebrate(t('Booking completed!'), { description: t('The client was told.') })
      await refreshAll()
    } catch (error) {
      toast.error(t('Could not complete the booking'), { description: error instanceof Error ? error.message : t('Please try again.') })
    } finally {
      setCompleting(false)
    }
  }

  if (isLoading) return <Loading />
  if (error) {
    return <p role="alert" className="m-4 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{error.message}</p>
  }
  if (requests.length === 0) {
    if (staff) return <Empty title={t('No bookings yet')} body={t('New bookings appear here for you to answer.')} cta={t('My businesses')} to="/profile/businesses" />
    return <Empty title={t('No direct requests yet')} body={t('Clients who book your service packages will appear here.')} cta={t('See my service')} to="/service-dashboard" />
  }

  return (
    <ul className="flex flex-col gap-3 px-4 pt-4 pb-6">
      {requests.map((application) => {
        const job = application.job
        if (!job) return null
        const accepted = application.status === 'ACCEPTED'
        const working = accepted && job.status === 'IN_PROGRESS'
        const answering = job.status === 'OPEN' && (application.status === 'INVITED' || application.status === 'OFFERED')
        const items = job.orderItems ?? []
        const enterCode = accepted && awaitingArrival(job)
        const canComplete = staff && working && job.arrivedAt
        const noPin = working && !job.location
        return (
          <li key={application.id}>
            <article className="overflow-hidden rounded-2xl border border-border bg-card">
              <div className="flex items-center justify-between gap-2 px-4 py-3">
                <ApplicationStatusBadge status={shownStatus(application.status, job.status)} />
                <span className="text-xs text-muted-foreground">{`${t('Booked')} ${timeAgo(application.createdAt)}`}</span>
              </div>
              <BookingSummary job={job} label={t('Booked by')} person={job.poster} place={job.landmark || gigPlace(job)} negotiable={false} />
              <ContactRow
                name={job.poster.fullName}
                phone={contactShared(application.status) && job.status !== 'COMPLETED' ? application.posterContact?.phoneNumber : null}
                chatId={canChat(application.status) ? application.id : null}
                to={working ? job.location : null}
              />
              {items.length > 1 || answering || noPin || enterCode || canComplete ? (
              <div className="flex flex-col gap-3 border-t border-border p-4">
              {items.length > 1 ? (
                <ul className="rounded-xl bg-secondary p-3 text-xs">
                  {items.map((item) => <li key={item.productId}>{item.productName} · {formatPeso(item.unitPrice)}</li>)}
                </ul>
              ) : null}
              {answering ? (
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="destructive" className="h-11" onClick={() => void respond(application, false)} disabled={responding?.id === application.id}>
                    {responding?.id === application.id && !responding.accept ? <BusyIcon /> : <X aria-hidden="true" />}
                    {t('Decline')}
                  </Button>
                  <Button className="h-11" onClick={() => void respond(application, true)} disabled={responding?.id === application.id}>
                    {responding?.id === application.id && responding.accept ? <BusyIcon /> : <CheckCircle2 aria-hidden="true" />}
                    {t('Accept')}
                  </Button>
                </div>
              ) : null}
              {noPin ? <WorkDirections job={job} /> : null}
              {enterCode ? <CodeButton side="enter" kind="GIG" id={job.id} /> : null}
              {canComplete ? <Button className="h-11" disabled={completing} onClick={() => void complete(job.id)}>{t('Mark as completed')}</Button> : null}
              </div>
              ) : null}
            </article>
          </li>
        )
      })}
    </ul>
  )
}
