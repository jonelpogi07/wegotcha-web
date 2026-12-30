import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Button, buttonVariants } from '@/components/ui/button'
import { useRefreshAll } from '@/hooks/use-api'
import { t } from '@/lib/t'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'
import type { JobPostDTO } from '@/types'
import { done, say } from '@/lib/done'

const BUTTON = 'h-11 w-full font-bold'

/** The poster's own open gig: still needed, or nobody applied yet. */
export function OwnerPrompt({ job }: { job: JobPostDTO }) {
  const refreshAll = useRefreshAll()
  const [busy, setBusy] = useState(false)
  const [closing, setClosing] = useState(false)
  if (!job.ownerPrompt) return null
  const asking = job.ownerPrompt === 'STILL_NEEDED'

  async function run(action: () => Promise<unknown>, tell: () => unknown) {
    setBusy(true)
    try {
      await action()
      await tell()
      setClosing(false)
      await refreshAll()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="owner-prompt" className="flex flex-col gap-3 rounded-2xl border border-warning-border bg-warning-soft p-4">
      <div className="flex flex-col gap-1 text-warning-ink">
        <h2 id="owner-prompt" className="text-base font-bold">{asking ? t('Do you still need help?') : t('No applicants yet')}</h2>
        <p className="text-sm">
          {asking ? t('This gig will close if you do not answer within a day.') : t('Raising the pay or inviting gigsters can help.')}
        </p>
      </div>
      {asking ? (
        <Button className={BUTTON} disabled={busy} onClick={() => run(() => api.jobs.stillOpen(job.id), () => say(t('Your gig stays open')))}>
          {t('Yes, keep it open')}
        </Button>
      ) : (
        <>
          <Link to={`/jobs/${job.id}/edit`} className={cn(buttonVariants(), BUTTON)}>{t('Raise the pay')}</Link>
          <Link to="/explore?tab=gigsters" className={cn(buttonVariants({ variant: 'outline' }), BUTTON)}>{t('Invite gigsters')}</Link>
        </>
      )}
      <Button variant="outline" className={BUTTON} disabled={busy} onClick={() => setClosing(true)}>
        {asking ? t('No, close it') : t('Close gig')}
      </Button>
      <ConfirmDialog
        open={closing}
        onOpenChange={setClosing}
        intent="destructive"
        title={t('Close this gig?')}
        description={t('Anyone who applied will be told. You can post it again anytime.')}
        confirmLabel={t('Yes, close it')}
        cancelLabel={t('Keep gig')}
        loading={busy}
        onConfirm={() => run(() => api.jobs.cancel(job.id), () => done(t('Gig closed'), { gone: true }))}
      />
    </section>
  )
}
