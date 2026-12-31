import { t } from '@/lib/t'
import { useState } from 'react'
import { toast } from 'sonner'
import { CheckCircle2 } from 'lucide-react'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { BusyIcon } from '@/components/done'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useRefreshAll } from '@/hooks/use-api'
import { parseManilaDateTime } from '@/lib/date-time'
import { done } from '@/lib/done'
import { parseHours } from '@/lib/service-booking'
import { api } from '@/services/api'
import type { JobPostDTO } from '@/types'

const started = (job: JobPostDTO) => job.status === 'IN_PROGRESS' && Boolean(job.arrivedAt)

/** Hourly gigs: the pay and the system fee follow from the hours. */
export function HoursBox({ value, onChange, disabled }: { value: string; onChange: (text: string) => void; disabled?: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="hours-worked">{t('Hours worked')}</Label>
      <Input id="hours-worked" inputMode="decimal" maxLength={5} value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} placeholder={t('Example: 3 or 2.5')} />
    </div>
  )
}

/** The hired person says the work is done; the client then has 24 hours to object. */
export function MarkDoneButton({ job }: { job: JobPostDTO }) {
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [hours, setHours] = useState('')
  const refreshAll = useRefreshAll()
  if (!started(job)) return null
  if (job.workerDoneAt) {
    return <p className="text-xs text-muted-foreground">{t('You said the work is done. It is marked completed when the client agrees, or after 24 hours.')}</p>
  }
  const hourly = job.compensationType === 'HOURLY'

  async function complete() {
    setBusy(true)
    try {
      await api.jobs.complete(job.id, hourly ? parseHours(hours) ?? undefined : undefined)
      setAsking(false)
      await done(t('The client was told'), { description: t('It is marked completed when the client agrees, or after 24 hours.') })
      await refreshAll()
    } catch (e) {
      toast.error(t('Could not save that'), { description: e instanceof Error ? e.message : t('Please try again.') })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Button className="h-11 w-full font-bold" onClick={() => setAsking(true)}>
        <CheckCircle2 aria-hidden="true" />
        {t('The work is done')}
      </Button>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        intent="success"
        title={t('Is the work finished?')}
        description={t('The client is told and has 24 hours to say it is not finished. Then it is marked completed and the system fee is taken from your GigCoins.')}
        confirmLabel={t('Yes, it is finished')}
        cancelLabel={t('Not yet')}
        loading={busy}
        disabled={hourly && parseHours(hours) == null}
        onConfirm={complete}
      >
        {hourly ? <HoursBox value={hours} onChange={setHours} disabled={busy} /> : null}
      </ConfirmDialog>
    </>
  )
}

/** The client stops the gig from closing by itself. */
export function NotFinishedButton({ job }: { job: JobPostDTO }) {
  const [busy, setBusy] = useState(false)
  const refreshAll = useRefreshAll()
  if (!started(job)) return null
  const said = parseManilaDateTime(job.notFinishedAt)
  // The worker may say "done" again after a "not finished": then the client can answer again.
  const justSaid = !job.workerDoneAt && said != null && Date.now() - said.getTime() < 86_400_000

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
        {job.workerDoneAt
          ? t('They said the work is done. If you do nothing, it is marked completed after 24 hours.') + (job.hoursWorked ? ' ' + t('Hours worked: {0}.', job.hoursWorked) : '')
          : justSaid
          ? t('You said it is not finished. It closes by itself 3 days after that.')
          : t('If nobody taps anything, it is marked completed 3 days after the arrival code was used.')}
      </p>
    </div>
  )
}
