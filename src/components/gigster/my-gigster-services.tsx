import { t } from '@/lib/t'
import { useRef, useState } from 'react'
import { Camera, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { ToggleSwitch } from '@/components/ui/toggle-switch'
import { GIG_CATEGORIES, CATEGORY_LABELS } from '@/lib/format'
import { useMyGigsterServices, useRefreshAll } from '@/hooks/use-api'
import { uploadGigsterServiceImage } from '@/lib/upload'
import { api } from '@/services/api'
import type { GigsterServiceDTO, GigsterServiceRequest, JobCategory } from '@/types'

/** Gigster-managed service items (picture + rate) shown on the Gigsters tab. */
export function MyGigsterServices() {
  const { data: services = [], isLoading } = useMyGigsterServices()
  const refreshAll = useRefreshAll()
  const [editing, setEditing] = useState<GigsterServiceDTO | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)

  async function save(request: GigsterServiceRequest) {
    if (editing) await api.users.updateGigsterService(editing.id, request)
    else await api.users.addGigsterService(request)
    await refreshAll()
    setEditing(undefined)
    toast.success(editing ? t('Service updated') : t('Service added'))
  }

  async function remove(service: GigsterServiceDTO) {
    if (!window.confirm(t('Delete "{0}"?', service.name))) return
    setBusy(true)
    try {
      await api.users.removeGigsterService(service.id)
      await refreshAll()
      toast.success(t('Service deleted'))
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
        <GigsterServiceEditor
          key={editing?.id ?? 'new'}
          item={editing ?? undefined}
          onSave={save}
          onCancel={() => setEditing(undefined)}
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
            <li key={service.id} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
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
                <Button size="icon-sm" variant="outline" aria-label={t('Delete {0}', service.name)} disabled={busy} onClick={() => void remove(service)}>
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function GigsterServiceEditor({
  item,
  onSave,
  onCancel,
}: {
  item?: GigsterServiceDTO
  onSave: (request: GigsterServiceRequest) => Promise<void>
  onCancel: () => void
}) {
  const [name, setName] = useState(item?.name ?? '')
  const [skill, setSkill] = useState<JobCategory | ''>(item?.skill ?? '')
  const [description, setDescription] = useState(item?.description ?? '')
  const [image] = useState(item?.image ?? '')
  const [rate, setRate] = useState(String(item?.rate ?? ''))
  const [estimatedDuration, setEstimatedDuration] = useState(item?.estimatedDuration ?? '')
  const [isActive, setIsActive] = useState(item?.isActive ?? true)
  const [file, setFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!skill) {
      toast.error(t('Choose a skill for this service'))
      return
    }
    setSaving(true)
    try {
      const uploaded = file ? await uploadGigsterServiceImage(file) : image || null
      await onSave({
        name: name.trim(),
        skill,
        description: description.trim() || null,
        image: uploaded,
        rate: Number(rate),
        estimatedDuration: estimatedDuration.trim() || null,
        isActive,
      })
    } catch (error) {
      toast.error(t('Could not save service'), {
        description: error instanceof Error ? error.message : t('Please try again.'),
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <h3 className="font-bold">{item ? t('Edit service') : t('Add service')}</h3>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="gigster-service-name">{t('Service name')}</Label>
        <Input id="gigster-service-name" value={name} onChange={(event) => setName(event.target.value)} required />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="gigster-service-skill">{t('Skill')}</Label>
        <Select value={skill} onValueChange={(value) => setSkill(value as JobCategory)} required>
          <SelectTrigger id="gigster-service-skill" aria-label={t('Skill')} className="h-11 w-full rounded-xl bg-background">
            <SelectValue>{skill ? CATEGORY_LABELS[skill] : t('Choose a skill')}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {GIG_CATEGORIES.map((option) => (
              <SelectItem key={option} value={option}>{CATEGORY_LABELS[option]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="gigster-service-description">{t('Description')}</Label>
        <Textarea id="gigster-service-description" value={description} onChange={(event) => setDescription(event.target.value)} rows={3} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="gigster-service-rate">{t('Rate (₱)')}</Label>
        <Input id="gigster-service-rate" type="number" min={0.01} step="0.01" value={rate} onChange={(event) => setRate(event.target.value)} required />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="gigster-service-duration">{t('Estimated duration')}</Label>
        <Input id="gigster-service-duration" value={estimatedDuration} onChange={(event) => setEstimatedDuration(event.target.value)} />
      </div>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
      <Button type="button" variant="outline" onClick={() => inputRef.current?.click()}>
        <Camera aria-hidden="true" />{file?.name ?? (image ? t('Change photo') : t('Choose photo'))}
      </Button>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span id="gigster-service-active-label">{t('Show on my gigster profile')}</span>
        <ToggleSwitch aria-labelledby="gigster-service-active-label" checked={isActive} onChange={setIsActive} />
      </div>
      <div className="flex gap-2">
        <Button type="button" variant="outline" className="flex-1" onClick={onCancel}>{t('Cancel')}</Button>
        <Button type="submit" className="flex-1" disabled={saving}>
          {saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}{t('Save')}
        </Button>
      </div>
    </form>
  )
}
