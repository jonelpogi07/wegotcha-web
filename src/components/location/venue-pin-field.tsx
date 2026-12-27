import { t } from '@/lib/t'
import { useState } from 'react'
import { LocationPinPicker } from '@/components/location/location-pin-picker'
import { SavedPinChips, SavePinForm } from '@/components/location/saved-pins'
import { VENUE_COPY, venueFor, venueReminder, type VenueKind } from '@/lib/venue'
import type { Pin } from '@/types'

type Source = 'home' | 'custom' | 'none'

/**
 * Where a booking, order or gig happens. `value` undefined means nothing is chosen yet (open gigs);
 * null means "no fixed place" when allowBlank, otherwise the default source.
 */
export function VenuePinField({
  kind,
  homePin,
  value,
  onChange,
  saveAsHome,
  onSaveAsHomeChange,
  allowBlank = false,
  hideSaveHome = false,
  hideTitle = false,
}: {
  kind: VenueKind
  homePin: Pin | null
  value: Pin | null | undefined
  onChange: (pin: Pin | null | undefined) => void
  saveAsHome: boolean
  onSaveAsHomeChange: (on: boolean) => void
  allowBlank?: boolean
  hideSaveHome?: boolean
  /** The form already shows the question as its own heading. */
  hideTitle?: boolean
}) {
  const sameAsHome = Boolean(value && homePin && value.lat === homePin.lat && value.lng === homePin.lng)
  const [source, setSource] = useState<Source | null>(() => {
    if (value === undefined) return null
    if (value === null) return allowBlank ? 'none' : 'home'
    return sameAsHome ? 'home' : 'custom'
  })
  const [customPin, setCustomPin] = useState<Pin | null>(value && !sameAsHome ? value : null)
  const copy = VENUE_COPY[kind]

  // No home pin yet: this choice asks for it, and the form saves it once sent.
  const settingHome = source === 'home' && !homePin

  function choose(next: Source) {
    setSource(next)
    if (!homePin) onSaveAsHomeChange(next === 'home')
    onChange(venueFor(next === 'home' && !homePin ? 'custom' : next, homePin, customPin))
  }

  function pickCustom(pin: Pin) {
    setCustomPin(pin)
    onChange(pin)
  }

  const options: { key: Source; label: string }[] = [
    // Editing a gig cannot save a home pin, so it is not offered there.
    ...(homePin || !hideSaveHome ? [{ key: 'home' as const, label: homePin ? t('Use my home pin') : t('Set my home pin') }] : []),
    { key: 'custom', label: kind === 'delivery' ? t('Pick another drop-off') : t('Pick another place') },
    ...(allowBlank ? [{ key: 'none' as const, label: t('No fixed place') }] : []),
  ]

  return (
    <fieldset className="flex flex-col gap-2">
      {hideTitle ? null : <legend className="text-sm font-semibold">{copy.title}</legend>}
      <p className="text-xs text-muted-foreground">{copy.help}</p>
      {settingHome ? (
        <p className="text-xs font-medium text-[var(--accent-ink)]">{t('Put the pin on your home. We save it for next time.')}</p>
      ) : source === 'home' && venueReminder(kind, true) ? (
        <p className="text-xs font-medium text-[var(--accent-ink)]">{venueReminder(kind, true)}</p>
      ) : null}
      <div className={`grid gap-2 ${options.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {options.map((option) => (
          <button
            key={option.key}
            type="button"
            aria-pressed={source === option.key}
            onClick={() => choose(option.key)}
            className={`min-h-11 rounded-xl border px-2 py-1.5 text-xs font-semibold ${source === option.key ? 'border-primary bg-primary/10 text-[var(--accent-ink)]' : 'border-border'}`}
          >
            {option.label}
          </button>
        ))}
      </div>
      {source === 'custom' ? <SavedPinChips value={customPin} onPick={pickCustom} /> : null}
      {source === 'custom' || settingHome ? <LocationPinPicker value={customPin} onChange={pickCustom} height={160} /> : null}
      {/* Without a home pin, the offer below is to save this as home. */}
      {homePin && source === 'custom' ? <SavePinForm pin={customPin} /> : null}
      {!homePin && source === 'custom' && value && !hideSaveHome ? <SaveHomePinCheckbox checked={saveAsHome} onChange={onSaveAsHomeChange} /> : null}
    </fieldset>
  )
}

/** Shown when the account has no home pin and the user just picked a place. */
export function SaveHomePinCheckbox({ checked, onChange }: { checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-2 text-sm">
      <input
        type="checkbox"
        className="size-4 accent-[var(--primary)]"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      {t('Save as my default home pin')}
    </label>
  )
}
