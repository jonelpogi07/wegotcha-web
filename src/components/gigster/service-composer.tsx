import { useEffect, useRef, useState } from 'react'
import { useBlocker } from 'react-router'
import { Ellipsis, Images, Loader2, Tag } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { photoTitleBar } from '@/components/photo-pager'
import { ComposerChip, ComposerHeader, ComposerPhotos, ComposerSheet, ComposerTool, PriceBox } from '@/components/post-job/composer-parts'
import { MoreRow } from '@/components/post-job/form-sheets'
import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ToggleSwitch } from '@/components/ui/toggle-switch'
import { UserAvatar } from '@/components/user-avatar'
import { useKeyboardInset } from '@/hooks/use-keyboard-inset'
import { useAuth } from '@/lib/auth'
import { CATEGORY_LABELS, GIG_CATEGORIES, formatPeso } from '@/lib/format'
import { priceState } from '@/lib/post-composer'
import { t } from '@/lib/t'
import { uploadGigsterServiceImage } from '@/lib/upload'
import { cn } from '@/lib/utils'
import type { GigsterServiceDTO, GigsterServiceRequest, JobCategory } from '@/types'

/** The main photo and five more. */
const MAX_WORK_PHOTOS = 6
const MIN_RATE = 0.01
/** Same shape as the photo on the gigster card. */
const CARD_ASPECT = 'aspect-[16/11]'

type WorkPhoto = { url: string; file?: File }

/** Add or edit a service right on the card clients will see, the way a gig is posted. */
export function ServiceComposer({ item, onSave, onClose }: { item?: GigsterServiceDTO; onSave: (request: GigsterServiceRequest) => Promise<void>; onClose: () => void }) {
  const { user } = useAuth()
  const keyboardInset = useKeyboardInset()
  const [name, setName] = useState(item?.name ?? '')
  const [skill, setSkill] = useState<JobCategory | null>(item?.skill ?? null)
  const [description, setDescription] = useState(item?.description ?? '')
  const [rate, setRate] = useState(item ? String(item.rate) : '')
  const [duration, setDuration] = useState(item?.estimatedDuration ?? '')
  const [isActive, setIsActive] = useState(item?.isActive ?? true)
  const [photos, setPhotos] = useState<WorkPhoto[]>(() => (item?.image ? [item.image, ...(item.photos ?? [])] : []).map((url) => ({ url })))
  const [sheet, setSheet] = useState<'skill' | 'more' | null>(null)
  const [showErrors, setShowErrors] = useState(false)
  const [askDiscard, setAskDiscard] = useState(false)
  const [saving, setSaving] = useState(false)
  const lock = useRef(false)

  const now = JSON.stringify([name, skill, description, rate, duration, isActive, photos.map((p) => p.url)])
  const [before] = useState(now)
  const price = priceState(rate, MIN_RATE)
  const problem = !name.trim() ? 'name' : price !== 'ok' ? 'price' : !skill ? 'skill' : null

  // Previews live until the form closes.
  const photosRef = useRef(photos)
  photosRef.current = photos
  useEffect(() => () => photosRef.current.forEach((p) => p.file && URL.revokeObjectURL(p.url)), [])

  // The phone's back button and links ask too.
  const blocker = useBlocker(({ currentLocation, nextLocation }) => now !== before && currentLocation.pathname !== nextLocation.pathname)

  // The name sits at the bottom of the photo, where the keyboard would cover it.
  useEffect(() => {
    const field = document.getElementById('service-name')
    if (keyboardInset && document.activeElement === field) field?.scrollIntoView({ block: 'nearest' })
  }, [keyboardInset])

  function close() {
    if (saving || askDiscard) return
    if (now === before) onClose()
    else setAskDiscard(true)
  }

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget
    const files = Array.from(input.files ?? [])
    input.value = ''
    const remaining = MAX_WORK_PHOTOS - photos.length
    if (files.length > remaining) toast.error(t('Only {0} photos allowed. Extra files were skipped.', MAX_WORK_PHOTOS))
    const added = files.slice(0, remaining).map((file) => ({ url: URL.createObjectURL(file), file }))
    setPhotos((prev) => [...prev, ...added])
  }

  function removePhoto(index: number) {
    const removed = photos[index]
    if (removed?.file) URL.revokeObjectURL(removed.url)
    setPhotos((prev) => prev.filter((_, i) => i !== index))
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (lock.current) return
    if (problem || !skill) {
      setShowErrors(true)
      if (problem === 'skill') setSheet('skill')
      else document.getElementById(problem === 'name' ? 'service-name' : 'amount')?.focus()
      return
    }
    lock.current = true
    setSaving(true)
    try {
      const urls = await Promise.all(photos.map((p) => (p.file ? uploadGigsterServiceImage(p.file) : p.url)))
      await onSave({
        name: name.trim(),
        skill,
        description: description.trim() || null,
        image: urls[0] ?? null,
        photos: urls.slice(1),
        rate: Number(rate),
        estimatedDuration: duration.trim() || null,
        isActive,
      })
    } catch (error) {
      toast.error(t('Could not save service'), { description: error instanceof Error ? error.message : t('Please try again.') })
    } finally {
      lock.current = false
      setSaving(false)
    }
  }

  if (!user) return null
  const title = item ? t('Edit service') : t('Add service')
  const pick = () => document.getElementById('service-photos')?.click()
  const note = !isActive
    ? t('Hidden. Clients cannot see this service.')
    : photos.length === 0
      ? t('Clients look at photos first. Add one of your work.')
      : photos.length === 1
        ? t('This is how clients see it in Gigsters.')
        : t('This is how clients see it in Gigsters. The other photos show when they open your profile.')
  const nameMissing = showErrors && !name.trim()
  const bar = (
    <div className={photoTitleBar}>
      <input
        id="service-name"
        aria-label={t('Service name (required)')}
        required
        aria-invalid={nameMissing}
        value={name}
        disabled={saving}
        enterKeyHint="next"
        autoComplete="off"
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
          e.preventDefault()
          document.getElementById('amount')?.focus()
        }}
        placeholder={t('Type the service name')}
        className={cn('-my-1.5 h-11 min-w-0 flex-1 border-b-2 bg-transparent outline-none placeholder:text-white/85 focus-visible:border-white', name.trim() ? 'border-transparent' : 'border-white')}
      />
      {name.trim() ? null : <span aria-hidden="true" className={cn('shrink-0 rounded-full bg-card px-2.5 text-xs leading-6 font-extrabold', nameMissing ? 'text-destructive-ink' : 'text-[var(--accent-ink)]')}>{t('Required')}</span>}
      {name.trim() || Number(rate) ? <span className="shrink-0 font-extrabold">{formatPeso(Number(rate) || 0)}</span> : null}
    </div>
  )

  return (
    <>
      <BottomSheetModal isOpen bare onClose={close} title={title} keyboardInset={keyboardInset} className="h-[86dvh] max-h-[86dvh]">
        <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
          <ComposerHeader title={title} onClose={close} disabled={saving}>
            <Button type="submit" variant="pill" className={cn('px-5', problem && 'opacity-50')} disabled={saving}>
              {saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {saving ? t('Saving…') : t('Save')}
            </Button>
          </ComposerHeader>
          <div className="no-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto pt-3 pb-3">
            <div className="flex items-center gap-3 px-4">
              <UserAvatar user={user} className="size-11.5" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="truncate font-bold">{user.fullName}</p>
                <div className="flex">
                  <ComposerChip icon={Tag} name={t('Skill')} label={skill ? CATEGORY_LABELS[skill] : t('Skill required')} bad={showErrors && !skill} disabled={saving} onClick={() => setSheet('skill')} />
                </div>
              </div>
            </div>
            {photos.length ? (
              <ComposerPhotos urls={photos.map((p) => p.url)} onRemove={removePhoto} disabled={saving} aspect={CARD_ASPECT} bar={bar} />
            ) : (
              <div className={cn(CARD_ASPECT, 'relative w-full bg-secondary')}>
                <button type="button" disabled={saving} onClick={pick} className="flex size-full flex-col items-center justify-center gap-1.5 pb-14 font-bold text-[var(--accent-ink)] outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset">
                  <Images className="size-8" aria-hidden="true" />
                  {t('Add photos')}
                </button>
                {bar}
              </div>
            )}
            {nameMissing ? <p role="alert" className="px-4 text-[13px] font-semibold text-destructive-ink">{t('Type the service name.')}</p> : null}
            <p className="px-4 text-[13px] text-muted-foreground">{note}</p>
            <MoreRow description={description} summary={[duration.trim() || t('Add details and how long it takes'), isActive ? t('Active') : t('Hidden')].join(' · ')} disabled={saving} onClick={() => setSheet('more')} />
          </div>

          <PriceBox service value={rate} onChange={setRate} min={MIN_RATE} state={price} error={showErrors && price !== 'ok'} errorText={t('Enter your price.')} disabled={saving} />
          <input id="service-photos" type="file" accept="image/*" multiple className="hidden" onChange={onPick} disabled={saving} />
          {/* Hidden while the phone keyboard is open, so the card and the price both fit. */}
          {keyboardInset ? null : (
            <div className="flex shrink-0 border-t border-border px-1.5 pt-0.5 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
              <ComposerTool icon={Images} tint="text-success-ink" label={t('Photo')} disabled={saving || photos.length >= MAX_WORK_PHOTOS} onClick={pick} />
              <ComposerTool icon={Tag} tint="text-[var(--accent-ink)]" label={t('Skill')} disabled={saving} onClick={() => setSheet('skill')} />
              <ComposerTool icon={Ellipsis} tint="text-muted-foreground" label={t('More')} disabled={saving} onClick={() => setSheet('more')} />
            </div>
          )}
        </form>
      </BottomSheetModal>

      <ComposerSheet open={sheet === 'skill'} title={t('Choose a skill')} onClose={() => setSheet(null)}>
        <div className="grid grid-cols-2 gap-2">
          {GIG_CATEGORIES.map((c) => (
            <button key={c} type="button" aria-pressed={skill === c} onClick={() => { setSkill(c); setSheet(null) }} className={cn('min-h-10 rounded-xl border px-3 py-1 text-left text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50', skill === c ? 'border-primary bg-primary-soft text-[var(--accent-ink)]' : 'border-border bg-card hover:border-foreground/30')}>
              {CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>
      </ComposerSheet>
      <ComposerSheet open={sheet === 'more'} title={t('Add more details')} onClose={() => setSheet(null)}>
        <div className="space-y-1.5">
          <Label htmlFor="service-description">{t('Description')}</Label>
          <Textarea id="service-description" value={description} onChange={(e) => setDescription(e.target.value)} rows={4} className="bg-card" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="service-duration">{t('Estimated duration')}</Label>
          <Input id="service-duration" value={duration} onChange={(e) => setDuration(e.target.value)} placeholder={t('e.g. 2-3 hours')} className="h-11 bg-card" />
        </div>
        <div className="flex items-center justify-between gap-3 text-sm">
          <span id="service-active-label">{t('Show on my gigster profile')}</span>
          <ToggleSwitch aria-labelledby="service-active-label" checked={isActive} onChange={setIsActive} />
        </div>
      </ComposerSheet>
      <ConfirmDialog open={askDiscard || blocker.state === 'blocked'} onOpenChange={(open) => { if (open) return; setAskDiscard(false); blocker.reset?.() }} title={t('Discard your changes?')} description={t('What you typed and added will be removed.')} confirmLabel={t('Discard')} cancelLabel={t('Keep editing')} intent="destructive" onConfirm={() => (blocker.state === 'blocked' ? blocker.proceed() : onClose())} />
    </>
  )
}
