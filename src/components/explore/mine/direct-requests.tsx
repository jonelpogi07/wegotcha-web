import { t } from '@/lib/t'
import { isServiceBookingOfMe } from '@/lib/explore-pills'
import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { CheckCircle2, Loader2, MessageCircle, X } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { WorkDirections } from '@/components/location/work-directions'
import { gigPlace } from '@/lib/geo'
import { CodeButton } from '@/components/arrival-code'
import { ApplicationStatusBadge } from '@/components/badges'
import { useMyApplications, useProviderBookings, useRefreshAll } from '@/hooks/use-api'
import { canChat } from '@/lib/application-access'
import { formatPay, formatSchedule } from '@/lib/format'
import { awaitingArrival, shownStatus } from '@/lib/service-booking'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'
import type { ApplicationDTO } from '@/types'
import { Loading, Empty } from '@/components/explore/mine/shared'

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
      toast.success(accept ? t('Service request accepted') : t('Service request declined'))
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
      toast.success(t('Booking completed'))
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
        return (
          <li key={application.id}>
            <article className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link to={`/jobs/${job.id}`} className="font-bold hover:text-[var(--accent-ink)]">{job.title}</Link>
                  <p className="mt-1 text-xs text-muted-foreground">{job.landmark || gigPlace(job)}</p>
                  <p className="mt-1 text-xs">{t('Booked by {0} · {1}', job.poster.fullName, formatSchedule(job))}</p>
                </div>
                <ApplicationStatusBadge status={shownStatus(application.status, job.status)} />
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-muted-foreground">{t('Service rate')}</span>
                <strong>{formatPay(job.serviceFee ?? job.amount, job.compensationType)}</strong>
              </div>
              {job.orderItems?.length ? (
                <ul className="rounded-xl bg-secondary p-3 text-xs">
                  {job.orderItems.map((item) => <li key={item.productId}>{item.productName} · ₱{item.unitPrice.toFixed(2)}</li>)}
                </ul>
              ) : null}
              {job.status === 'OPEN' && (application.status === 'INVITED' || application.status === 'OFFERED') ? (
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="destructive" onClick={() => void respond(application, false)} disabled={responding?.id === application.id}>
                    {responding?.id === application.id && !responding.accept ? <Loader2 className="animate-spin" aria-hidden="true" /> : <X aria-hidden="true" />}
                    {t('Decline')}
                  </Button>
                  <Button onClick={() => void respond(application, true)} disabled={responding?.id === application.id}>
                    {responding?.id === application.id && responding.accept ? <Loader2 className="animate-spin" aria-hidden="true" /> : <CheckCircle2 aria-hidden="true" />}
                    {t('Accept')}
                  </Button>
                </div>
              ) : null}
              {application.status === 'ACCEPTED' ? <WorkDirections job={job} /> : null}
              {application.status === 'ACCEPTED' && awaitingArrival(job) ? <CodeButton side="enter" kind="GIG" id={job.id} /> : null}
              {staff && application.status === 'ACCEPTED' && job.status === 'IN_PROGRESS' && job.arrivedAt ? (
                <Button disabled={completing} onClick={() => void complete(job.id)}>{t('Mark as completed')}</Button>
              ) : null}
              {canChat(application.status) ? (
                <Link to={`/messages/${application.id}`} className={cn(buttonVariants({ variant: 'outline' }), 'w-full')}>
                  <MessageCircle aria-hidden="true" />{' '}{t('Message client')}
                </Link>
              ) : null}
            </article>
          </li>
        )
      })}
    </ul>
  )
}
