import { t } from '@/lib/t'
import { useState } from 'react'
import { Bookmark } from 'lucide-react'
import { toast } from 'sonner'
import { LocationPinPicker } from '@/components/location/location-pin-picker'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useSavedPins } from '@/hooks/use-api'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'
import type { Pin } from '@/types'
import { done } from '@/lib/done'
import { BusyIcon, FadeRow } from '@/components/done'

const samePlace = (a: Pin | null, b: { lat: number; lng: number }) => a != null && a.lat === b.lat && a.lng === b.lng

/** The places this person saved, one tap each. */
export function SavedPinChips({ value, onPick }: { value: Pin | null; onPick: (pin: Pin) => void }) {
  const { data: pins } = useSavedPins()
  if (!pins?.length) return null
  return (
    <div role="group" aria-label={t('Saved places')} className="flex flex-wrap gap-2">
      {pins.map((p) => {
        const on = samePlace(value, p)
        return (
          <button
            key={p.id}
            type="button"
            aria-pressed={on}
            // No label: the name they gave the place is private and must not go out with an order.
            onClick={() => onPick({ lat: p.lat, lng: p.lng, label: null })}
            className={cn(
              'inline-flex min-h-10 max-w-full items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
              on ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)]' : 'border-border bg-card',
            )}
          >
            <Bookmark className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{p.name}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Keeps the chosen pin under a name, for next time. Hidden when there is no pin or it is saved already. */
export function SavePinForm({ pin, onSaved }: { pin: Pin | null; onSaved?: () => void }) {
  const { data: pins, mutate } = useSavedPins()
  const [name, setName] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  if (!pin || !pins || pins.some((p) => samePlace(pin, p))) return null

  async function save() {
    if (!pin || !name?.trim() || saving) return
    setSaving(true)
    try {
      await api.savedPins.add({ name: name.trim(), lat: pin.lat, lng: pin.lng })
      await done(t('Place saved'))
      await mutate()
      setName(null)
      onSaved?.()
    } catch (e) {
      toast.error(t('Could not save the place'), { description: e instanceof Error ? e.message : t('Please try again.') })
    } finally {
      setSaving(false)
    }
  }

  if (name == null) {
    return (
      <button type="button" onClick={() => setName('')} className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-[var(--accent-ink)]">
        <Bookmark className="size-4" aria-hidden="true" />
        {t('Save this place for next time')}
      </button>
    )
  }
  return (
    <div className="flex gap-2">
      <Input
        autoFocus
        aria-label={t('Name of the place')}
        value={name}
        maxLength={40}
        onChange={(event) => setName(event.target.value)}
        // This sits inside a booking or gig form, which Enter would send.
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return
          event.preventDefault()
          void save()
        }}
        placeholder={t('Example: Work, Mama\'s house')}
        className="h-11 flex-1 rounded-xl"
      />
      <Button type="button" className="h-11" disabled={!name.trim() || saving} onClick={() => void save()}>{saving ? <BusyIcon /> : null}{t('Save')}</Button>
    </div>
  )
}

/** Profile: every saved place besides home, with a way to add and remove one. */
export function SavedPinList() {
  const { data: pins, mutate } = useSavedPins()
  const [adding, setAdding] = useState(false)
  const [pin, setPin] = useState<Pin | null>(null)

  async function remove(id: number) {
    try {
      await api.savedPins.remove(id)
      await done(t('Place removed'), { gone: true, row: `pin-${id}` })
      await mutate()
    } catch (e) {
      toast.error(t('Could not remove the place'), { description: e instanceof Error ? e.message : t('Please try again.') })
    }
  }

  return (
    <section aria-labelledby="other-places-heading" className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <h2 id="other-places-heading" className="text-sm font-bold">{t('Other places')}</h2>
      <p className="text-xs text-muted-foreground">{t('Pick these with one tap when you post, book or order. Only you can see them.')}</p>
      {pins?.length ? (
        <ul className="flex flex-col gap-2">
          {pins.map((p) => (
            <FadeRow key={p.id} id={`pin-${p.id}`} className="flex min-h-12 items-center gap-2 rounded-xl border border-border pl-3">
              <Bookmark className="size-4 shrink-0 text-[var(--accent-ink)]" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{p.name}</span>
              <Button type="button" variant="ghost" className="h-11 text-destructive-ink hover:text-destructive-ink" aria-label={t('Remove {0}', p.name)} onClick={() => void remove(p.id)}>{t('Remove')}</Button>
            </FadeRow>
          ))}
        </ul>
      ) : null}
      {adding ? (
        <>
          <LocationPinPicker value={pin} onChange={setPin} height={180} />
          <SavePinForm pin={pin} onSaved={() => { setAdding(false); setPin(null) }} />
        </>
      ) : (
        <Button type="button" variant="outline" onClick={() => setAdding(true)}>{t('Add a place')}</Button>
      )}
    </section>
  )
}
