import { t } from '@/lib/t'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { DirectRequests } from '@/components/explore/mine/direct-requests'
import { Empty, Loading } from '@/components/explore/mine/shared'
import { StoreOrders } from '@/components/explore/mine/store-orders'
import { PageHeader } from '@/components/layout/app-shell'
import { RoomBlocksSheet } from '@/components/property/room-blocks-sheet'
import { StaysTab } from '@/components/property/stays-tab'
import { Invite } from '@/components/staff/workplaces'
import { Button } from '@/components/ui/button'
import { ToggleSwitch } from '@/components/ui/toggle-switch'
import { useMerchant, useProperty, useRefreshAll, useWorkplaces } from '@/hooks/use-api'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { businessKindOf } from '@/lib/staff'
import { api } from '@/services/api'
import type { WorkplaceDTO } from '@/types'
import { done, say } from '@/lib/done'

/** One business as its staff see it: the daily work, without the owner's settings. */
export function WorkPage() {
  const params = useParams()
  const kind = businessKindOf(params.kind)
  const { data, isLoading, error } = useWorkplaces()
  const work = data?.find((w) => w.kind === kind && w.businessId === Number(params.id))
  useDocumentTitle(work?.name ?? t('Staff'))
  return (
    <>
      <PageHeader title={work?.name ?? t('Staff')} backTo="/profile/businesses" />
      {isLoading ? <Loading />
        : error ? <p role="alert" className="m-4 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{error.message}</p>
          : !work ? <Empty title={t('You are not staff here')} body={t('The owner may have removed you, or the business is closed.')} cta={t('My businesses')} to="/profile/businesses" />
            : !work.active ? <div className="px-4 pt-4"><Invite invite={work} /></div>
              : <Work work={work} />}
    </>
  )
}

function Work({ work }: { work: WorkplaceDTO }) {
  const navigate = useNavigate()
  const refreshAll = useRefreshAll()
  const [leaving, setLeaving] = useState(false)
  const [busy, setBusy] = useState(false)

  async function leave() {
    setBusy(true)
    try {
      await api.staff.remove(work.id)
      await done(t('You no longer work here'), { gone: true })
      await navigate('/profile/businesses', { replace: true })
      await refreshAll()
    } catch (e) {
      toast.error(t('Could not leave'), { description: e instanceof Error ? e.message : t('Please try again.') })
      setBusy(false)
    }
  }

  return (
    <main className="flex flex-col pb-6">
      <p className="px-4 pt-4 text-xs text-muted-foreground">{t('You are staff here. {0} owns it and sees what you do.', work.ownerName)}</p>
      {work.kind === 'MERCHANT' ? <StoreWork work={work} /> : null}
      {work.kind === 'PROPERTY' ? <><RoomDates propertyId={work.businessId} /><StaysTab side="owner" staff={work} /></> : null}
      {work.kind === 'SERVICE' ? <DirectRequests providerId={work.businessId} staff /> : null}
      <Button variant="ghost" className="mx-4 text-muted-foreground" onClick={() => setLeaving(true)}>{t('Stop working here')}</Button>
      <ConfirmDialog
        open={leaving}
        onOpenChange={setLeaving}
        title={t('Stop working at {0}?', work.name)}
        description={t('You stop seeing its orders and bookings. The owner must invite you again to come back.')}
        confirmLabel={t('Stop working here')}
        cancelLabel={t('Stay')}
        intent="destructive"
        loading={busy}
        onConfirm={leave}
      />
    </main>
  )
}

function StoreWork({ work }: { work: WorkplaceDTO }) {
  const { data: store, mutate } = useMerchant(work.businessId)
  const { mutate: refreshWork } = useWorkplaces()
  const [busy, setBusy] = useState(false)

  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true)
    try {
      await action()
      say(success)
      await Promise.all([mutate(), refreshWork()])
    } catch (e) {
      toast.error(t('Could not save'), { description: e instanceof Error ? e.message : t('Please try again.') })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 px-4 pt-4 pb-6">
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
        <span id="store-open" className="text-sm font-semibold">{t('Store is open')}</span>
        <ToggleSwitch aria-labelledby="store-open" checked={work.open ?? false} disabled={busy}
          onChange={(open) => void run(() => api.staff.setOpen(work.businessId, open), open ? t('Store opened') : t('Store closed'))} />
      </div>
      <StoreOrders staff={work} />
      {store?.products?.length ? (
        <section aria-labelledby="stock-heading" className="flex flex-col gap-2">
          <h2 id="stock-heading" className="text-sm font-bold">{t('In stock')}</h2>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card px-4">
            {store.products.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                <span id={`stock-${p.id}`} className="min-w-0 truncate text-sm">{p.name}</span>
                <ToggleSwitch aria-labelledby={`stock-${p.id}`} checked={p.inStock} disabled={busy}
                  onChange={(inStock) => void run(() => api.merchants.setProductStock(work.businessId, p.id, inStock), inStock ? t('Back in stock') : t('Marked out of stock'))} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}

function RoomDates({ propertyId }: { propertyId: number }) {
  const { data: property } = useProperty(propertyId)
  const [open, setOpen] = useState<number | null>(null)
  const room = property?.rooms.find((r) => r.id === open)
  if (!property?.rooms.length) return null
  return (
    <section aria-labelledby="dates-heading" className="flex flex-col gap-2 px-4 pt-4">
      <h2 id="dates-heading" className="text-sm font-bold">{t('Block dates')}</h2>
      <div className="flex flex-wrap gap-2">
        {property.rooms.map((r) => <Button key={r.id} variant={r.id === open ? 'default' : 'outline'} onClick={() => setOpen(r.id)}>{r.name}</Button>)}
      </div>
      {room ? <RoomBlocksSheet key={room.id} propertyId={propertyId} room={room} onClose={() => setOpen(null)} /> : null}
    </section>
  )
}
