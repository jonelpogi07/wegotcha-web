import { t } from '@/lib/t'
import { useState, useRef, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { HelpCircle, Loader2, MapPin, Mic, Minus, Plus, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ToggleSwitch } from '@/components/ui/toggle-switch'
import { LocationSelect } from '@/components/ui/location-select'
import { LandmarkInput } from '@/components/location/landmark-input'
import { VenuePinField } from '@/components/location/venue-pin-field'
import { useRefreshAll } from '@/hooks/use-api'
import { useLandmark } from '@/hooks/use-landmark'
import { useSaveHomePin } from '@/hooks/use-save-home-pin'
import { useSystemSettings } from '@/hooks/use-system-settings'
import { useAuth } from '@/lib/auth'
import { RequireAuth } from '@/components/require-auth'
import { usePhoneGate } from '@/components/phone-gate'
import { guessCategory } from '@/lib/gig-guess'
import { defaultLocationKey } from '@/lib/locations'
import { gigDescription } from '@/lib/post-again'
import { defaultVenue, venueCreateFields } from '@/lib/venue'
import {
  GIG_CATEGORIES,
  CATEGORY_LABELS,
  COMPENSATION_TYPE_LABELS,
  PAYMENT_LABELS,
  PAYMENT_METHODS,
  TIMING_LABELS,
} from '@/lib/format'
import { cn } from '@/lib/utils'
import { api, polishGigText } from '@/services/api'
import { manilaDateTimeInputToApi, getManilaDateTimeParts } from '@/lib/date-time'
import { uploadGigImage } from '@/lib/upload'
import type { CompensationType, JobCategory, JobTiming, PaymentMethod, Pin } from '@/types'
import { ScheduledDateTime } from '@/components/post-job/ScheduledDateTime'
import { usePostJobModal } from '@/context/PostJobModalContext'
import { isSpeechRecognitionSupported } from '@/components/explore/voice-to-gig-sheet'
import {
  FeatureTutorialModal,
  hasSeenTutorial,
  POST_GIG_TUTORIAL_STEPS,
  VOICE_TO_GIG_TUTORIAL_STEPS,
} from '@/components/feature-tutorial-modal'

const chip = 'h-10 rounded-xl border px-3 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50'
const chipOn = 'border-primary bg-primary-soft text-[var(--accent-ink)]'
const chipOff = 'border-border bg-card text-foreground hover:border-foreground/30'
const textLink = 'min-h-8 rounded-md text-sm font-bold text-[var(--accent-ink)] hover:underline outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

const MAX_IMAGES = 4

type GigImage = { id: string; url: string; file?: File }

/** One screen: what, how much, where, when. Everything else has a default and sits under "more details". */
export function PostJobModalContent() {
  const { close: closeModal, draft, openVoiceToGig } = usePostJobModal()
  const navigate = useNavigate()
  const refreshAll = useRefreshAll()
  const { user } = useAuth()
  const { data: systemSettings } = useSystemSettings()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  // Picked by hand; until then the words decide.
  const [pickedCategory, setPickedCategory] = useState<JobCategory | null>(null)
  const [categoryOpen, setCategoryOpen] = useState(false)
  const category = pickedCategory ?? guessCategory(title) ?? guessCategory(description) ?? 'OTHER'
  const [compensationType, setCompensationType] = useState<CompensationType>('FIXED')
  const [amount, setAmount] = useState('')
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>(['CASH'])
  const { ensurePhone, phoneGate } = usePhoneGate()
  const [pickedLocation, setLocationKey] = useState<string | null>(null)
  const ownKey = defaultLocationKey(user)
  const locationKey = pickedLocation ?? ownKey
  const { landmark, setLandmark, remember: rememberLandmark } = useLandmark(locationKey)
  const [timing, setTiming] = useState<JobTiming>('URGENT')
  const [scheduledAt, setScheduledAt] = useState('')
  const [duration, setDuration] = useState('')
  const [images, setImages] = useState<GigImage[]>([])
  const [isNegotiable, setIsNegotiable] = useState(false)
  const [placeOpen, setPlaceOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const homePin: Pin | null = user?.homeLat != null && user?.homeLng != null
    ? { lat: user.homeLat, lng: user.homeLng }
    : null
  // Null until the user chooses; inside it, undefined = not chosen yet and null = no fixed place.
  const [venuePick, setVenuePick] = useState<{ pin: Pin | null | undefined } | null>(null)
  const venue: Pin | null | undefined = venuePick ? venuePick.pin : defaultVenue(homePin, ownKey, locationKey)
  const [venueKey, setVenueKey] = useState(0)
  const [saveAsHome, setSaveAsHome] = useState(true)
  const saveHomePin = useSaveHomePin()
  const imagesScrollRef = useRef<HTMLDivElement>(null)
  const [showErrors, setShowErrors] = useState(false)
  const [isFormDisabled, setPosting] = useState(false)
  const lock = useRef(false) // flips at once so a double click cannot post twice
  const [rawVoiceDraft, setRawVoiceDraft] = useState<{ title: string; description: string } | null>(null)
  const [isPolishingVoiceText, setIsPolishingVoiceText] = useState(false)
  const [voicePolishUnavailable, setVoicePolishUnavailable] = useState(false)
  const voicePolishRequestRef = useRef(0)
  const speechRecognitionSupported = isSpeechRecognitionSupported()
  const autoShowVoiceTutorial = useMemo(() => hasSeenTutorial('post-gig'), [])

  const amountNum = amount.trim() === '' ? NaN : Number(amount)
  // Admin-configurable floor (System Settings → Gig Settings), default ₱20.
  const minGigAmount = systemSettings?.minGigRate ?? 20
  const amountRequiredMessage = t('Please enter a rate or budget (minimum ₱{0}) before continuing.', minGigAmount)

  const nowManila = new Date()
  const manilaParts = getManilaDateTimeParts(nowManila)
  const pad = (n: number) => String(n).padStart(2, '0')
  const minDateTimeLocal = `${manilaParts.year}-${pad(manilaParts.month)}-${pad(manilaParts.day)}T${pad(manilaParts.hour)}:${pad(manilaParts.minute)}`

  // In screen order: the first one is scrolled to.
  const errors = {
    title: title.trim().length < 5 ? t('Give your gig a short, clear title.') : null,
    amount: Number.isNaN(amountNum) || amountNum < minGigAmount ? amountRequiredMessage : null,
    location: !locationKey ? t('Choose your barangay.') : null,
    venue: venue === undefined ? t('Choose where the work happens, or pick No fixed place.') : null,
    schedule: timing === 'SCHEDULED' && !scheduledAt ? t('Pick a date and time.') : null,
    pastDate: timing === 'SCHEDULED' && scheduledAt && scheduledAt < minDateTimeLocal ? t('Cannot schedule a gig in the past.') : null,
    payment: paymentMethods.length === 0 ? t('Choose at least one payment method.') : null,
  }
  const ERROR_PLACE: Record<keyof typeof errors, string> = {
    title: 'title', amount: 'amount', location: 'location', venue: 'post-venue', schedule: 'post-schedule', pastDate: 'post-schedule', payment: 'post-payment',
  }

  // A spoken draft or "Post again" fills the form.
  useEffect(() => {
    if (!draft) return
    setTitle(draft.title)
    setDescription(draft.description)
    const isVoiceDraft = draft.rawVoiceTitle !== undefined || draft.rawVoiceDescription !== undefined
    const cleanTitle = draft.title
    const cleanDescription = draft.description
    setRawVoiceDraft(isVoiceDraft
      ? {
          title: draft.rawVoiceTitle ?? draft.title,
          description: draft.rawVoiceDescription ?? draft.description,
        }
      : null)
    setIsPolishingVoiceText(false)
    setVoicePolishUnavailable(false)
    setPickedCategory(isVoiceDraft ? null : (draft.category ?? null))
    if (draft.amount) setAmount(draft.amount)
    if (draft.paymentMethods) setPaymentMethods(draft.paymentMethods)
    if (draft.timing) setTiming(draft.timing)
    if (draft.scheduledAt) setScheduledAt(draft.scheduledAt)
    else if (draft.timing === 'URGENT') setScheduledAt('')
    if (draft.isNegotiable !== undefined) setIsNegotiable(draft.isNegotiable)
    if (draft.locationKey) changeLocation(draft.locationKey)
    if (draft.landmark) setLandmark(draft.landmark)
    if (draft.compensationType) setCompensationType(draft.compensationType)
    if (draft.duration) setDuration(draft.duration)
    if (draft.images) setImages(draft.images.map((url) => ({ id: url, url })))
    if (draft.venue !== undefined) {
      setVenuePick({ pin: draft.venue })
      setVenueKey((k) => k + 1)
    }
    setMoreOpen(true)
    setShowErrors(false)

    if (!isVoiceDraft) return
    const requestId = ++voicePolishRequestRef.current
    setIsPolishingVoiceText(true)
    void polishGigText({ title: cleanTitle, details: cleanDescription })
      .then((polished) => {
        if (voicePolishRequestRef.current !== requestId) return
        setTitle((current) => current === cleanTitle ? polished.title : current)
        setDescription((current) => current === cleanDescription ? polished.details : current)
      })
      .catch(() => {
        if (voicePolishRequestRef.current === requestId) setVoicePolishUnavailable(true)
      })
      .finally(() => {
        if (voicePolishRequestRef.current === requestId) setIsPolishingVoiceText(false)
      })

    return () => {
      voicePolishRequestRef.current += 1
    }
  }, [draft])

  // Previews live until the form closes.
  const imagesRef = useRef(images)
  imagesRef.current = images
  useEffect(() => () => imagesRef.current.forEach((img) => img.file && URL.revokeObjectURL(img.url)), [])

  /** A pin or home default from one barangay must not follow the gig to another. */
  function changeLocation(key: string) {
    if (key === locationKey) return
    setLocationKey(key)
    if (venuePick?.pin !== null) setVenuePick(null)
  }

  function pickCategory(c: JobCategory) {
    setPickedCategory(c)
    setCategoryOpen(false)
  }

  function togglePayment(m: PaymentMethod) {
    setPaymentMethods((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]))
  }

  async function onPickImages(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget
    const files = Array.from(input.files ?? [])
    input.value = ''
    if (files.length === 0) return
    const remaining = MAX_IMAGES - images.length
    if (remaining <= 0) {
      toast.error(t('Maximum {0} photos allowed.', MAX_IMAGES))
      return
    }
    if (files.length > remaining) {
      toast.error(t('Only {0} photos allowed. Extra files were skipped.', MAX_IMAGES))
    }
    const selected = files.slice(0, remaining)
    const next = [...images]
    for (const file of selected) {
      const objectUrl = URL.createObjectURL(file)
      next.push({ id: crypto.randomUUID(), url: objectUrl, file })
    }
    setImages(next)
  }

  function removeImage(index: number) {
    const container = imagesScrollRef.current
    const scrollLeft = container?.scrollLeft ?? 0
    const removed = images[index]
    if (removed?.file) {
      URL.revokeObjectURL(removed.url)
    }
    setImages((prev) => prev.filter((_, i) => i !== index))
    requestAnimationFrame(() => {
      if (container) container.scrollLeft = scrollLeft
    })
  }

  async function resolveImageUrls(): Promise<string[]> {
    const existing = images.filter((img) => !img.file).map((img) => img.url)
    const toUpload = images.filter((img): img is GigImage & { file: File } => Boolean(img.file))
    if (toUpload.length === 0) return existing
    const uploaded = await Promise.all(toUpload.map((img) => uploadGigImage(img.file)))
    return [...existing, ...uploaded]
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (lock.current) return
    const problem = (Object.keys(errors) as (keyof typeof errors)[]).find((key) => errors[key])
    if (problem) {
      setShowErrors(true)
      if (errors.location || errors.venue) setPlaceOpen(true)
      if (errors.payment) setMoreOpen(true)
      // A part that just opened is only on the page after the next render.
      setTimeout(() => {
        const field = document.getElementById(ERROR_PLACE[problem])
        field?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        field?.focus({ preventScroll: true })
      }, 50)
      return
    }
    lock.current = true
    try {
      if (!(await ensurePhone())) return
      setPosting(true)
      const [barangay, city] = locationKey.split('|')
      const job = await api.jobs.create({
        title: title.trim(),
        category,
        description: gigDescription(title, description),
        compensationType,
        amount: amountNum,
        paymentMethods,
        barangay,
        city,
        landmark: landmark.trim(),
        ...venueCreateFields(venue),
        timing,
        scheduledAt: timing === 'SCHEDULED' ? manilaDateTimeInputToApi(scheduledAt) : null,
        estimatedDuration: duration.trim() || null,
        images: await resolveImageUrls(),
        isNegotiable,
      })
      toast.success(t('Gig posted'), { description: t('Your gig is live on Explore for part-timers to discover.') })
      rememberLandmark()
      await saveHomePin(venue ?? null, saveAsHome, locationKey)
      await refreshAll()
      closeModal()
      navigate(`/jobs/${job.id}`)
    } catch (err) {
      toast.error(t('Could not post gig'), {
        description: err instanceof Error ? err.message : t('Please review your details and try again.'),
      })
    } finally {
      lock.current = false
      setPosting(false)
    }
  }

  const err = (key: keyof typeof errors) =>
    showErrors && errors[key] ? (
      <p className="text-xs font-medium text-destructive" role="alert">
        {errors[key]}
      </p>
    ) : null

  function revertToRawVoiceText() {
    if (!rawVoiceDraft) return
    voicePolishRequestRef.current += 1
    setIsPolishingVoiceText(false)
    setVoicePolishUnavailable(false)
    setTitle(rawVoiceDraft.title)
    setDescription(rawVoiceDraft.description)
  }

  const needsPlace = !locationKey || venue === undefined
  const showPlace = placeOpen || needsPlace
  const isHome = Boolean(venue && homePin && venue.lat === homePin.lat && venue.lng === homePin.lng)
  const moreSummary = [
    ...paymentMethods.map((m) => PAYMENT_LABELS[m]),
    COMPENSATION_TYPE_LABELS[compensationType],
    isNegotiable ? t('Negotiable rate') : t('Fixed price'),
    ...(images.length ? [t('Photos: {0}', images.length)] : []),
  ].join(' · ')

  return (
    <RequireAuth title={t('Log in to post a gig')}>
      <div className="flex min-h-0 flex-1 flex-col">
      <form id="post-gig-form" onSubmit={onSubmit} noValidate className="no-scrollbar min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="title">{t('What do you need done?')}</Label>
            <div className="flex items-center gap-2">
              {isPolishingVoiceText ? (
                <span role="status" className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                  {t('Polishing text…')}
                </span>
              ) : voicePolishUnavailable ? (
                <span role="status" className="text-[11px] text-muted-foreground">{t('Using cleaned text')}</span>
              ) : null}
              {rawVoiceDraft !== null ? (
                <button
                  type="button"
                  className="text-[11px] font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground"
                  onClick={revertToRawVoiceText}
                >
                  {t('Revert to raw voice text')}
                </button>
              ) : null}
              <FeatureTutorialModal
                tutorialId="post-gig"
                title={t('Posting a Gig')}
                description={t('A quick guide to creating and publishing your gig.')}
                steps={POST_GIG_TUTORIAL_STEPS}
                autoShow
              />
            </div>
          </div>
          <Input
            id="title"
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('e.g. Linis ng bahay, dalawang kwarto')}
            className="h-11 bg-card"
            aria-invalid={showErrors && Boolean(errors.title)}
            disabled={isFormDisabled}
          />
          {err('title')}
          {speechRecognitionSupported ? (
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => openVoiceToGig(true)} disabled={isFormDisabled} className="min-h-10 border-[var(--accent-border)] bg-primary-soft font-bold text-[var(--accent-ink)]">
                <Mic className="size-4" aria-hidden="true" />
                {t('Say it instead')}
              </Button>
              <FeatureTutorialModal
                tutorialId="voice-to-gig"
                title={t('Voice-to-Gig')}
                description={t('Create a gig with your voice.')}
                steps={VOICE_TO_GIG_TUTORIAL_STEPS}
                autoShow={autoShowVoiceTutorial}
                triggerLabel=""
                triggerAriaLabel={t('How Voice-to-Gig works')}
                triggerIcon={HelpCircle}
                triggerClassName="h-10 w-10 rounded-lg p-0 text-muted-foreground hover:bg-muted hover:text-foreground"
              />
            </div>
          ) : null}
        </div>

        {title.trim() || categoryOpen ? (
          <div className="space-y-2">
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>{t('Category')}: <strong className="text-foreground">{CATEGORY_LABELS[category]}</strong></span>
              <button type="button" className={textLink} aria-label={t('Change category')} aria-expanded={categoryOpen} disabled={isFormDisabled} onClick={() => setCategoryOpen((open) => !open)}>
                {categoryOpen ? t('Close') : t('Change')}
              </button>
            </p>
            {categoryOpen ? (
              <div className="grid grid-cols-2 gap-2">
                {GIG_CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={category === c}
                    onClick={() => pickCategory(c)}
                    className={cn(chip, 'text-left', category === c ? chipOn : chipOff)}
                    disabled={isFormDisabled}
                  >
                    {CATEGORY_LABELS[c]}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="space-y-2">
          <p className="text-sm font-medium" aria-hidden="true">{t('How much will you pay?')}</p>
          <Label htmlFor="amount" className="sr-only">
            {t('Amount in pesos (required)')}
          </Label>
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-lg font-bold text-muted-foreground">
              ₱
            </span>
            <Input
                            id="amount"
              inputMode="numeric"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder={compensationType === 'HOURLY' ? '150' : '500'}
              className={cn(
                'h-12 bg-card pr-16 pl-8 text-lg font-bold',
                showErrors && errors.amount && 'border-destructive focus-visible:ring-destructive/40',
              )}
              aria-invalid={showErrors && Boolean(errors.amount)}
              disabled={isFormDisabled}
            />
            <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm text-muted-foreground">
              {compensationType === 'HOURLY' ? '/ hour' : t('total')}
            </span>
          </div>
          {err('amount') ??
            (amount === '' ? (
              <p className="text-xs text-muted-foreground">{t('Required · minimum ₱{0}', minGigAmount)}</p>
            ) : null)}
        </div>

        <fieldset className="space-y-3">
          <legend className="sr-only">{t('Where?')}</legend>
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium" aria-hidden="true">{t('Where?')}</p>
            {needsPlace ? null : (
              <button type="button" className={textLink} aria-label={t('Change place')} aria-expanded={showPlace} disabled={isFormDisabled} onClick={() => setPlaceOpen((open) => !open)}>
                {showPlace ? t('Done') : t('Change')}
              </button>
            )}
          </div>
          {showPlace ? (
            <>
              <LocationSelect
                id="location"
                value={locationKey}
                onValueChange={(value) => {
                  changeLocation(value)
                  setPlaceOpen(true)
                }}
                className="h-11"
                disabled={isFormDisabled}
                ariaLabel={t('Barangay / City')}
              />
              {err('location')}
              <div id="post-venue" tabIndex={-1} className="space-y-2 outline-none">
                <VenuePinField
                  key={`${venueKey}-${locationKey}`}
                  kind="gig"
                  allowBlank
                  homePin={homePin}
                  value={venue}
                  onChange={(pin) => {
                    setVenuePick({ pin })
                    setPlaceOpen(true)
                  }}
                  saveAsHome={saveAsHome}
                  onSaveAsHomeChange={setSaveAsHome}
                />
                {err('venue')}
              </div>
              <LandmarkInput id="landmark" label={t('Landmark')} value={landmark} onChange={setLandmark} disabled={isFormDisabled} />
            </>
          ) : (
            <p className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm">
              <MapPin className="size-4 shrink-0 text-[var(--accent-ink)]" aria-hidden="true" />
              <span className="min-w-0 break-words">
                {[locationKey.replace('|', ', '), venue === null ? t('No fixed place') : isHome ? t('Your home pin') : t('Pinned place'), landmark.trim()].filter(Boolean).join(' · ')}
              </span>
            </p>
          )}
        </fieldset>

        <fieldset id="post-schedule" tabIndex={-1} className="space-y-2">
          <legend className="text-sm font-medium">{t('When?')}</legend>
          <div className="grid grid-cols-3 gap-2">
            {(['URGENT', 'SCHEDULED', 'FLEXIBLE'] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={timing === t}
                onClick={() => !isFormDisabled && setTiming(t)}
                className={cn(chip, 'px-2 text-xs', timing === t ? chipOn : chipOff)}
                disabled={isFormDisabled}
              >
                {TIMING_LABELS[t]}
              </button>
            ))}
          </div>
          {timing === 'SCHEDULED' ? (
            <ScheduledDateTime
              value={scheduledAt}
              onChange={setScheduledAt}
              disabled={isFormDisabled}
              aria-invalid={showErrors && Boolean(errors.schedule || errors.pastDate)}
              error={(showErrors && (errors.schedule || errors.pastDate)) || undefined}
            />
          ) : null}
        </fieldset>

        <div className="rounded-2xl border border-border p-3.5">
          <button type="button" aria-expanded={moreOpen} onClick={() => setMoreOpen((open) => !open)} className="flex min-h-10 w-full items-center gap-3 rounded-lg text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            {moreOpen ? <Minus className="size-5 shrink-0 text-[var(--accent-ink)]" aria-hidden="true" /> : <Plus className="size-5 shrink-0 text-[var(--accent-ink)]" aria-hidden="true" />}
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{t('Add photos or more details')}</span>
              <span className="block text-xs text-muted-foreground">{moreSummary}</span>
            </span>
          </button>
          {moreOpen ? (
            <div className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="description">{t('Details')}</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t('Ano ang kailangan, gaano kalaki, may kailangan bang dalhin?')}
                  rows={4}
                  maxLength={2000}
                  className="bg-card"
                  disabled={isFormDisabled}
                />
              </div>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">{t('Gig photos')}</legend>
                <p className="text-xs text-muted-foreground">
                  {t('Up to {0} photos. These help nearby helpers see what the gig involves.', MAX_IMAGES)}
                </p>
                <div ref={imagesScrollRef} className="grid grid-cols-2 gap-3 w-full" role="region" aria-label={t('Gig photos')}>
                  {images.map((img, i) => (
                    <div key={i} className="relative group aspect-square w-full rounded-xl overflow-hidden border border-border bg-secondary">
                      <img
                        src={img.url}
                        alt={t('Gig photo {0}', i + 1)}
                        className="object-cover w-full h-full"
                      />
                      {i === 0 && (
                        <span className="absolute top-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white">
                          {t('Cover')}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => !isFormDisabled && removeImage(i)}
                        aria-label={t('Remove photo {0}', i + 1)}
                        className="absolute top-2 right-2 p-1.5 bg-black/60 rounded-full text-white hover:bg-black/80 transition-colors"
                        disabled={isFormDisabled}
                      >
                        <span className="sr-only">{t('Remove')}</span>
                        <span aria-hidden="true">×</span>
                      </button>
                    </div>
                  ))}
                  {images.length < MAX_IMAGES && (
                    <div className="aspect-square w-full flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-secondary hover:border-primary/50 transition-colors cursor-pointer group">
                      <input
                        id="images"
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={onPickImages}
                        disabled={isFormDisabled}
                      />
                      <button
                        type="button"
                        onClick={() => !isFormDisabled && document.getElementById('images')?.click()}
                        className="flex flex-col items-center justify-center w-full h-full"
                        disabled={isFormDisabled}
                      >
                        <Plus className="size-6 mb-1.5 text-muted-foreground group-hover:text-[var(--accent-ink)] transition-colors" aria-hidden="true" />
                        <span className="text-xs text-muted-foreground group-hover:text-[var(--accent-ink)] transition-colors">
                          {t('Add photos')}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </fieldset>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">{t('Pay type')}</legend>
                <div className="grid grid-cols-2 gap-2">
                  {(['FIXED', 'HOURLY'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={compensationType === t}
                      onClick={() => !isFormDisabled && setCompensationType(t)}
                      className={cn(chip, compensationType === t ? chipOn : chipOff)}
                      disabled={isFormDisabled}
                    >
                      {COMPENSATION_TYPE_LABELS[t]}
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-3 pt-1">
                  <span id="post-negotiable-label" className="text-sm font-medium">{t('Negotiable rate')}</span>
                  <ToggleSwitch
                    aria-labelledby="post-negotiable-label"
                    checked={isNegotiable}
                    onChange={setIsNegotiable}
                    disabled={isFormDisabled}
                  />
                </div>
                <div className="text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><RefreshCw className="size-3.5" aria-hidden="true" />{t('Open to counter-offers from Gigsters')}</span>
                </div>
              </fieldset>
              <fieldset id="post-payment" tabIndex={-1} className="space-y-2">
                <legend className="text-sm font-medium">{t('Payment method')}</legend>
                <div className="grid grid-cols-3 gap-2">
                  {PAYMENT_METHODS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={paymentMethods.includes(m)}
                      onClick={() => !isFormDisabled && togglePayment(m)}
                      className={cn(chip, paymentMethods.includes(m) ? chipOn : chipOff)}
                      disabled={isFormDisabled}
                    >
                      {PAYMENT_LABELS[m]}
                    </button>
                  ))}
                </div>
                {err('payment')}
              </fieldset>
              <div className="space-y-1.5">
                <Label htmlFor="duration">
                  {t('Estimated duration (optional)')}
                </Label>
                <Input
                  id="duration"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder={t('e.g. 2-3 hours')}
                  className="h-11 bg-card"
                  disabled={isFormDisabled}
                />
              </div>
            </div>
          ) : null}
        </div>
        <p className="text-center text-xs text-muted-foreground">{t('Free to post. You choose who to hire.')}</p>
      </form>

      <div className="shrink-0 border-t border-border bg-background/95 px-4 py-3 backdrop-blur">
        <Button type="submit" form="post-gig-form" className="h-12 w-full text-base font-bold" disabled={isFormDisabled}>
          {isFormDisabled ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          {isFormDisabled ? t('Posting…') : t('Post gig')}
        </Button>
      </div>
      {phoneGate}
      </div>
    </RequireAuth>
  )
}
