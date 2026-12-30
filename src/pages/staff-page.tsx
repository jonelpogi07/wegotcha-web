import { t } from '@/lib/t'
import { useState, type FormEvent } from 'react'
import { Navigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Loading } from '@/components/explore/mine/shared'
import { PageHeader } from '@/components/layout/app-shell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ToggleSwitch } from '@/components/ui/toggle-switch'
import { useStaff, useStaffActions } from '@/hooks/use-api'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { timeAgo } from '@/lib/format'
import { businessKindOf, type BusinessKind } from '@/lib/staff'
import { api } from '@/services/api'
import type { StaffMemberDTO } from '@/types'
import { done, say } from '@/lib/done'
import { BusyIcon, FadeRow } from '@/components/done'

const DASHBOARDS: Record<BusinessKind, string> = { MERCHANT: '/merchant-dashboard', SERVICE: '/service-dashboard', PROPERTY: '/property-dashboard' }

const ALLOWED: Record<BusinessKind, string> = {
  MERCHANT: t('Staff can answer orders, mark items ready or out of stock, open and close the store, and show the pickup code.'),
  SERVICE: t('Staff can answer bookings, chat with clients, enter the arrival code and mark a booking as completed.'),
  PROPERTY: t('Staff can answer booking requests, block dates, chat with guests and check them in.'),
}

/** The owner's list of people who help run one business. */
export function StaffPage() {
  const params = useParams()
  const kind = businessKindOf(params.kind)
  const id = Number(params.id)
  useDocumentTitle(t('Staff'))
  if (!kind || !Number.isInteger(id)) return <Navigate to="/profile/businesses" replace />
  return (
    <>
      <PageHeader title={t('Staff')} backTo={DASHBOARDS[kind]} />
      <StaffList kind={kind} id={id} />
    </>
  )
}

function StaffList({ kind, id }: { kind: BusinessKind; id: number }) {
  const { data: staff, error, mutate } = useStaff(kind, id)
  const { data: actions } = useStaffActions(kind, id)
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<StaffMemberDTO | null>(null)

  async function run(action: () => Promise<unknown>, tell: () => unknown): Promise<boolean> {
    setBusy(true)
    try {
      await action()
      await tell()
      await mutate()
      return true
    } catch (e) {
      toast.error(t('Could not update your staff'), { description: e instanceof Error ? e.message : t('Please try again.') })
      return false
    } finally {
      setBusy(false)
    }
  }

  async function add(event: FormEvent) {
    event.preventDefault()
    setAdding(true)
    if (await run(() => api.staff.add(kind, id, email.trim()), () => done(t('Invite sent')))) setEmail('')
    setAdding(false)
  }

  if (error) return <p role="alert" className="m-4 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{error.message}</p>
  if (!staff) return <Loading />
  return (
    <main className="flex flex-col gap-4 px-4 pt-4 pb-6">
      <p className="text-sm text-muted-foreground">{t('{0} Prices, earnings and your GCash account stay with you.', ALLOWED[kind])}</p>

      <form onSubmit={(e) => void add(e)} className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4">
        <Label htmlFor="staff-email">{t('Add staff')}</Label>
        <Input id="staff-email" type="email" required autoComplete="off" placeholder={t('Email of their wegotcha account')} value={email} onChange={(e) => setEmail(e.target.value)} />
        <p className="text-xs text-muted-foreground">{t('They use their own account, need a verified ID, and must accept your invite.')}</p>
        <Button type="submit" disabled={busy || !email.trim()}>{adding ? <BusyIcon /> : null}{t('Send invite')}</Button>
      </form>

      {staff.length === 0 ? <p className="text-center text-sm text-muted-foreground">{t('No staff yet.')}</p> : (
        <ul className="flex flex-col gap-3">
          {staff.map((s) => (
            <FadeRow key={s.id} id={`staff-${s.id}`} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{s.name ?? s.email}</p>
                  <p className="truncate text-xs text-muted-foreground">{s.active ? s.email : t('Waiting for them to accept')}</p>
                </div>
                <Button size="sm" variant="destructive" disabled={busy} onClick={() => setRemoving(s)}>{t('Remove')}</Button>
              </div>
              {kind !== 'SERVICE' ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p id={`pay-${s.id}`} className="text-sm font-medium">{t('Can confirm payments')}</p>
                    <p className="text-xs text-muted-foreground">{t('Turn on only for someone who can see your GCash.')}</p>
                  </div>
                  <ToggleSwitch aria-labelledby={`pay-${s.id}`} checked={s.canConfirmPayments} disabled={busy}
                    onChange={(on) => void run(() => api.staff.allowPayments(s.id, on), () => say(on ? t('They can confirm payments') : t('Only you can confirm payments')))} />
                </div>
              ) : null}
            </FadeRow>
          ))}
        </ul>
      )}

      {actions?.length ? (
        <section aria-labelledby="staff-actions" className="flex flex-col gap-2">
          <h2 id="staff-actions" className="text-sm font-bold">{t('What staff did')}</h2>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card px-4">
            {actions.map((a) => (
              <li key={a.id} className="py-3 text-sm">
                <p>{a.action}</p>
                <p className="text-xs text-muted-foreground">{a.who} · {timeAgo(a.at)}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <ConfirmDialog
        open={removing != null}
        onOpenChange={(open) => { if (!open) setRemoving(null) }}
        title={t('Remove {0}?', removing?.name ?? removing?.email ?? '')}
        description={t('They stop seeing this business right away. You can invite them again later.')}
        confirmLabel={t('Remove')}
        cancelLabel={t('Keep')}
        intent="destructive"
        loading={busy}
        onConfirm={async () => { if (removing) await run(() => api.staff.remove(removing.id), async () => { await done(t('Removed'), { gone: true, row: `staff-${removing.id}` }); setRemoving(null) }) }}
      />
    </main>
  )
}
