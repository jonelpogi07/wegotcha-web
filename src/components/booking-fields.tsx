import { t } from '@/lib/t'
import { useState } from 'react'
import { MapPin, Minus, Plus } from 'lucide-react'
import { LandmarkInput } from '@/components/location/landmark-input'
import { VenuePinField } from '@/components/location/venue-pin-field'
import { ScheduledDateTime } from '@/components/post-job/ScheduledDateTime'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { LocationSelect } from '@/components/ui/location-select'
import { ToggleSwitch } from '@/components/ui/toggle-switch'
import { useLandmark } from '@/hooks/use-landmark'
import { useSaveHomePin } from '@/hooks/use-save-home-pin'
import { useAuth } from '@/lib/auth'
import { manilaDateTimeInputToApi } from '@/lib/date-time'
import { PAYMENT_LABELS, PAYMENT_METHODS, TIMING_LABELS } from '@/lib/format'
import { defaultLocationKey } from '@/lib/locations'
import { cn } from '@/lib/utils'
import { defaultVenue } from '@/lib/venue'
import type { JobTiming, PaymentMethod, Pin } from '@/types'

/** Where, when and the few optional answers of a direct booking, shared by the gigster and service forms. */
export function useBookingForm(kind: 'gigster' | 'service') {
  const { user } = useAuth()
  const ownKey = defaultLocationKey(user)
  const [pickedLocation, setPickedLocation] = useState<string | null>(null)
  const locationKey = pickedLocation ?? ownKey
  const { landmark, setLandmark, remember } = useLandmark(locationKey)
  const homePin: Pin | null = user?.homeLat != null && user?.homeLng != null ? { lat: user.homeLat, lng: user.homeLng } : null
  const [pinPick, setPinPick] = useState<{ pin: Pin | null | undefined } | null>(null)
  const pin = (pinPick ? pinPick.pin : defaultVenue(homePin, ownKey, locationKey)) ?? undefined
  const [saveAsHome, setSaveAsHome] = useState(true)
  const saveHomePin = useSaveHomePin()
  const [placeOpen, setPlaceOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [timing, setTiming] = useState<JobTiming>('FLEXIBLE')
  const [scheduledAt, setScheduledAt] = useState('')
  const [duration, setDuration] = useState('')
  const [isNegotiable, setIsNegotiable] = useState(false)
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>(['CASH'])

  /** A pin from one barangay must not follow the booking to another. */
  function changeLocation(key: string) {
    setPlaceOpen(true)
    if (key === locationKey) return
    setPickedLocation(key)
    setPinPick(null)
  }

  /** The first thing still missing, with its part opened; null when the booking can be sent. */
  function check(): string | null {
    if (!locationKey) return t('Choose a place first.')
    if (!pin) return kind === 'service' ? t('Set where the service should happen.') : t('Set where the gig will happen.')
    if (timing === 'SCHEDULED' && !scheduledAt) return t('Pick a date and time.')
    if (paymentMethods.length === 0) {
      setMoreOpen(true)
      return t('Choose at least one payment method.')
    }
    return null
  }

  /** What both booking calls share. Only after `check` passed. */
  function request() {
    const [barangay, city] = locationKey.split('|')
    return {
      paymentMethods,
      barangay,
      city,
      landmark: landmark.trim(),
      locationLat: pin!.lat,
      locationLng: pin!.lng,
      timing,
      scheduledAt: timing === 'SCHEDULED' ? manilaDateTimeInputToApi(scheduledAt) : null,
      estimatedDuration: duration.trim() || null,
    }
  }

  /** Once the booking went through: keep the place for next time. */
  async function keepPlace() {
    remember()
    await saveHomePin(pin!, saveAsHome, locationKey)
  }

  return {
    kind, locationKey, changeLocation, landmark, setLandmark, homePin, pin, setPinPick, saveAsHome, setSaveAsHome,
    placeOpen, setPlaceOpen, moreOpen, setMoreOpen, timing, setTiming, scheduledAt, setScheduledAt,
    duration, setDuration, isNegotiable, setIsNegotiable, paymentMethods, setPaymentMethods, check, request, keepPlace,
  }
}

const chip = 'min-h-10 rounded-xl border px-2 text-xs font-semibold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50'
const chipOn = 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'

export function BookingFields({ form, disabled }: { form: ReturnType<typeof useBookingForm>; disabled: boolean }) {
  const {
    kind, locationKey, landmark, homePin, pin, placeOpen, setPlaceOpen, moreOpen, setMoreOpen,
    timing, duration, isNegotiable, paymentMethods,
  } = form
  const isHome = Boolean(pin && homePin && pin.lat === homePin.lat && pin.lng === homePin.lng)
  const needsPlace = !locationKey || !pin
  const showPlace = placeOpen || needsPlace
  const moreSummary = [
    ...paymentMethods.map((m) => PAYMENT_LABELS[m]),
    ...(kind === 'gigster' && isNegotiable ? [t('Open to price negotiation')] : []),
    ...(duration.trim() ? [duration.trim()] : []),
  ].join(' · ')

  return (
    <>
      <fieldset className="space-y-3">
        <legend className="sr-only">{t('Where?')}</legend>
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold" aria-hidden="true">{t('Where?')}</p>
          {needsPlace ? null : (
            <button type="button" className="min-h-8 rounded text-sm font-bold text-[var(--accent-ink)] outline-none focus-visible:ring-3 focus-visible:ring-ring/50" aria-label={t('Change place')} aria-expanded={showPlace} disabled={disabled} onClick={() => setPlaceOpen((open) => !open)}>
              {showPlace ? t('Done') : t('Change')}
            </button>
          )}
        </div>
        {showPlace ? (
          <>
            <LocationSelect id={`${kind}-booking-location`} value={locationKey} onValueChange={form.changeLocation} disabled={disabled} ariaLabel={t('Barangay / City')} />
            <VenuePinField
              key={locationKey}
              kind={kind}
              homePin={homePin}
              value={pin}
              onChange={(next) => {
                form.setPinPick({ pin: next })
                setPlaceOpen(true)
              }}
              saveAsHome={form.saveAsHome}
              onSaveAsHomeChange={form.setSaveAsHome}
            />
            <LandmarkInput id={`${kind}-booking-landmark`} label={t('Landmark')} value={landmark} onChange={form.setLandmark} disabled={disabled} />
          </>
        ) : (
          <p className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm">
            <MapPin className="size-4 shrink-0 text-[var(--accent-ink)]" aria-hidden="true" />
            <span className="min-w-0 break-words">
              {[locationKey.replace('|', ', '), isHome ? t('Your home pin') : t('Pinned place'), landmark.trim()].filter(Boolean).join(' · ')}
            </span>
          </p>
        )}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">{t('When?')}</legend>
        <div className="grid grid-cols-3 gap-2">
          {(['URGENT', 'SCHEDULED', 'FLEXIBLE'] as const).map((value) => (
            <button key={value} type="button" aria-pressed={timing === value} disabled={disabled} onClick={() => form.setTiming(value)} className={cn(chip, timing === value ? chipOn : 'border-border')}>
              {TIMING_LABELS[value]}
            </button>
          ))}
        </div>
        {timing === 'SCHEDULED' ? (
          <ScheduledDateTime id={`${kind}-booking-scheduled`} value={form.scheduledAt} onChange={form.setScheduledAt} disabled={disabled} />
        ) : null}
      </fieldset>

      <div className="rounded-2xl border border-border p-3">
        <button type="button" aria-expanded={moreOpen} onClick={() => setMoreOpen((open) => !open)} className="flex min-h-10 w-full items-center gap-3 rounded-lg text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          {moreOpen ? <Minus className="size-5 shrink-0 text-[var(--accent-ink)]" aria-hidden="true" /> : <Plus className="size-5 shrink-0 text-[var(--accent-ink)]" aria-hidden="true" />}
          <span className="min-w-0">
            <span className="block text-sm font-semibold">{t('Payment and other details')}</span>
            <span className="block text-xs text-muted-foreground">{moreSummary}</span>
          </span>
        </button>
        {moreOpen ? (
          <div className="mt-3 space-y-4">
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">{t('Payment method')}</legend>
              <div className="grid grid-cols-3 gap-2">
                {PAYMENT_METHODS.map((m) => {
                  const active = paymentMethods.includes(m)
                  return (
                    <button key={m} type="button" aria-pressed={active} disabled={disabled} onClick={() => form.setPaymentMethods((now) => (active ? now.filter((x) => x !== m) : [...now, m]))} className={cn(chip, active ? chipOn : 'border-border')}>
                      {PAYMENT_LABELS[m]}
                    </button>
                  )
                })}
              </div>
            </fieldset>
            {kind === 'gigster' ? (
              <div className="flex items-center justify-between gap-3">
                <span id="booking-negotiable-label" className="text-sm font-medium">{t('Open to price negotiation')}</span>
                <ToggleSwitch aria-labelledby="booking-negotiable-label" checked={isNegotiable} onChange={form.setIsNegotiable} disabled={disabled} />
              </div>
            ) : null}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${kind}-booking-duration`}>{t('Estimated duration (optional)')}</Label>
              <Input id={`${kind}-booking-duration`} value={duration} disabled={disabled} placeholder={t('e.g. 2-3 hours')} onChange={(event) => form.setDuration(event.target.value.slice(0, 40))} />
            </div>
          </div>
        ) : null}
      </div>
    </>
  )
}
