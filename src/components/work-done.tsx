import { t } from '@/lib/t'
import { useState } from 'react'
import { toast } from 'sonner'
import { CheckCircle2 } from 'lucide-react'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { BusyIcon } from '@/components/done'
import { Button } from '@/components/ui/button'
import { useRefreshAll } from '@/hooks/use-api'
import { parseManilaDateTime } from '@/lib/date-time'
import { celebrate, done, justFinished } from '@/lib/done'
import { isDirectBooking } from '@/lib/service-booking'
import { waitingStore } from '@/lib/waiting-store'
import { api } from '@/services/api'
import type { JobPostDTO } from '@/types'

const started = (job: JobPostDTO) => job.status === 'IN_PROGRESS' && Boolean(job.arrivedAt)

/** The hired person closes the work once the arrival code was used. */
export function MarkDoneButton({ job }: { job: JobPostDTO }) {
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const refreshAll = useRefreshAll()
  if (!started(job)) return null

  async function complete() {
    setBusy(true)
    try {
      await api.jobs.complete(job.id)
      justFinished(waitingStore, `job:${job.id}`, 'over') // they tapped it, so no second pop-up
      setAsking(false)
      await celebrate(isDirectBooking(job) ? t('Booking completed!') : t('Gig completed!'), { description: t('The client was told.') })
      await refreshAll()
    } catch (e) {
      toast.error(t('Could not mark it as completed'), { description: e instanceof Error ? e.message : t('Please try again.') })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Button className="h-11 w-full font-bold" onClick={() => setAsking(true)}>
        <CheckCircle2 aria-hidden="true" />
        {t('Mark as completed')}
      </Button>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        intent="success"
        title={t('Is the work finished?')}
        description={t('The client is told, and the system fee is taken from your GigCoins. This cannot be undone.')}
        confirmLabel={t('Yes, it is finished')}
        cancelLabel={t('Not yet')}
        loading={busy}
        onConfirm={complete}
      />
    </>
  )
}

/** The client stops the gig from closing by itself. */
export function NotFinishedButton({ job }: { job: JobPostDTO }) {
  const [busy, setBusy] = useState(false)
  const refreshAll = useRefreshAll()
  if (!started(job)) return null
  const said = parseManilaDateTime(job.notFinishedAt)
  const justSaid = said != null && Date.now() - said.getTime() < 86_400_000

  async function notFinished() {
    setBusy(true)
    try {
      await api.jobs.notFinished(job.id)
      await done(t('Noted: not finished yet'), { description: t('We told them. The gig stays open for 3 more days.') })
      await refreshAll()
    } catch (e) {
      toast.error(t('Could not save that'), { description: e instanceof Error ? e.message : t('Please try again.') })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-1">
      {justSaid ? null : (
        <Button variant="outline" className="h-11 w-full font-semibold" onClick={() => void notFinished()} disabled={busy}>
          {busy ? <BusyIcon /> : null}
          {t('Not finished yet')}
        </Button>
      )}
      <p className="text-xs text-muted-foreground">
        {justSaid
          ? t('You said it is not finished. It closes by itself 3 days after that.')
          : t('If nobody taps anything, it is marked completed 3 days after the arrival code was used.')}
      </p>
    </div>
  )
}
