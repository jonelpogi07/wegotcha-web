import { t } from '@/lib/t'
import { useState } from 'react'
import { Link } from 'react-router'
import { BriefcaseBusiness } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useRefreshAll, useWorkplaces } from '@/hooks/use-api'
import { KIND_LABELS, workPath } from '@/lib/staff'
import { api } from '@/services/api'
import type { WorkplaceDTO } from '@/types'
import { done } from '@/lib/done'
import { BusyIcon } from '@/components/done'

/** Businesses this person helps run, and invites to answer. Nothing when there are none. */
export function Workplaces() {
  const { data } = useWorkplaces()
  if (!data?.length) return null
  return (
    <section aria-labelledby="workplaces-heading" className="flex flex-col gap-3">
      <h2 id="workplaces-heading" className="text-sm font-bold">{t('Where I am staff')}</h2>
      {data.map((w) => w.active ? (
        <Link key={w.id} to={workPath(w.kind, w.businessId)} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 transition-colors hover:bg-secondary">
          <BriefcaseBusiness className="size-5 shrink-0 text-[var(--accent-ink)]" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{w.name}</span>
            <span className="block truncate text-xs text-muted-foreground">{t('{0} · owned by {1}', KIND_LABELS[w.kind], w.ownerName)}</span>
          </span>
          <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold">{t('Staff')}</span>
        </Link>
      ) : <Invite key={w.id} invite={w} />)}
    </section>
  )
}

export function Invite({ invite }: { invite: WorkplaceDTO }) {
  const refreshAll = useRefreshAll()
  const [busy, setBusy] = useState<'accept' | 'decline' | null>(null)

  async function answer(accept: boolean) {
    setBusy(accept ? 'accept' : 'decline')
    try {
      await (accept ? api.staff.accept(invite.id) : api.staff.remove(invite.id))
      await done(accept ? t('You are now staff of {0}', invite.name) : t('Invite declined'), { gone: !accept })
      await refreshAll()
    } catch (e) {
      toast.error(t('Could not answer the invite'), { description: e instanceof Error ? e.message : t('Please try again.') })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3">
      <p className="text-sm"><strong>{invite.ownerName}</strong>{' '}{t('wants you to help run')}{' '}<strong>{invite.name}</strong>{t('. You will answer orders or bookings for them.')}</p>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="destructive" disabled={busy != null} onClick={() => void answer(false)}>{busy === 'decline' ? <BusyIcon /> : null}{t('Decline')}</Button>
        <Button disabled={busy != null} onClick={() => void answer(true)}>{busy === 'accept' ? <BusyIcon /> : null}{t('Accept')}</Button>
      </div>
    </div>
  )
}
