import { t } from '@/lib/t'
import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { confirmDelete } from '@/components/confirm-host'
import { ServiceComposer } from '@/components/gigster/service-composer'
import { Button } from '@/components/ui/button'
import { CATEGORY_LABELS } from '@/lib/format'
import { useMyGigsterServices, useRefreshAll } from '@/hooks/use-api'
import { api } from '@/services/api'
import type { GigsterServiceDTO, GigsterServiceRequest } from '@/types'
import { done } from '@/lib/done'
import { FadeRow } from '@/components/done'

/** Gigster-managed service items (picture + rate) shown on the Gigsters tab. */
export function MyGigsterServices() {
  const { data: services = [], isLoading } = useMyGigsterServices()
  const refreshAll = useRefreshAll()
  const [editing, setEditing] = useState<GigsterServiceDTO | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)

  async function save(request: GigsterServiceRequest) {
    if (editing) await api.users.updateGigsterService(editing.id, request)
    else await api.users.addGigsterService(request)
    await done(editing ? t('Service updated') : t('Service added'))
    setEditing(undefined)
    void refreshAll().catch(() => {})
  }

  async function remove(service: GigsterServiceDTO) {
    if (!await confirmDelete(t('Delete "{0}"?', service.name))) return
    setBusy(true)
    try {
      await api.users.removeGigsterService(service.id)
      await done(t('Service deleted'), { gone: true, row: `gigster-service-${service.id}` })
      await refreshAll()
    } catch (error) {
      toast.error(t('Could not delete service'), {
        description: error instanceof Error ? error.message : t('Please try again.'),
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="gigster-services-heading" className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 id="gigster-services-heading" className="text-sm font-bold">{t('My gigster services')}</h2>
          <p className="text-xs text-muted-foreground">{t('Add pictures and rates so clients can book you directly.')}</p>
        </div>
        <Button size="sm" onClick={() => setEditing(null)}><Plus aria-hidden="true" />{t('Add')}</Button>
      </div>
      {editing !== undefined ? (
        <ServiceComposer
          key={editing?.id ?? 'new'}
          item={editing ?? undefined}
          onSave={save}
          onClose={() => setEditing(undefined)}
        />
      ) : null}
      {isLoading ? (
        <p className="text-sm text-muted-foreground">{t('Loading services…')}</p>
      ) : services.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
          {t('No services yet. Add one so clients can book you from the Gigsters tab.')}
        </p>
      ) : (
        <ul className="space-y-2">
          {services.map((service) => (
            <FadeRow key={service.id} id={`gigster-service-${service.id}`} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
              {service.image ? (
                <img src={service.image} alt="" className="size-14 shrink-0 rounded-lg object-cover" />
              ) : (
                <div className="size-14 shrink-0 rounded-lg bg-secondary" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{service.name}</p>
                <p className="truncate text-xs font-medium text-[var(--accent-ink)]">
                  {service.skill ? CATEGORY_LABELS[service.skill] : t('No skill linked')}
                </p>
                <p className="text-xs text-muted-foreground">
                  ₱{service.rate} · {service.isActive ? t('Active') : t('Hidden')}
                  {service.estimatedDuration ? ` · ${service.estimatedDuration}` : ''}
                </p>
              </div>
              <div className="flex flex-col gap-1">
                <Button size="icon-sm" variant="outline" aria-label={t('Edit {0}', service.name)} onClick={() => setEditing(service)}>
                  <Pencil aria-hidden="true" />
                </Button>
                <Button size="icon-sm" variant="destructive" aria-label={t('Delete {0}', service.name)} disabled={busy} onClick={() => void remove(service)}>
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            </FadeRow>
          ))}
        </ul>
      )}
    </section>
  )
}
