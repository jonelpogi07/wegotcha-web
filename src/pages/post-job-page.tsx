import { t } from '@/lib/t'
import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ChevronRight, Clock, Ellipsis, HelpCircle, Images, Loader2, MapPin, Mic, RefreshCw } from 'lucide-react'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { ComposerChip, ComposerHeader, ComposerPhotos, ComposerSheet, ComposerTool, GigWords, LookStrip, PriceBox } from '@/components/post-job/composer-parts'
import { UserAvatar } from '@/components/user-avatar'
import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal'
import { Button } from '@/components/ui/button'
import { NO_LOOK, type CardLook } from '@/lib/card-color'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ToggleSwitch } from '@/components/ui/toggle-switch'
import { LandmarkInput } from '@/components/location/landmark-input'
import { VenuePinField } from '@/components/location/venue-pin-field'
import { useRefreshAll } from '@/hooks/use-api'
import { useKeyboardInset } from '@/hooks/use-keyboard-inset'
import { useLandmark } from '@/hooks/use-landmark'
import { useSaveHomePin } from '@/hooks/use-save-home-pin'
import { useSystemSettings } from '@/hooks/use-system-settings'
import { useAuth } from '@/lib/auth'
import { RequireAuth } from '@/components/require-auth'
import { usePhoneGate } from '@/components/phone-gate'
import { guessCategory } from '@/lib/gig-guess'
import { defaultLocationKey } from '@/lib/locations'
import { gigDescription } from '@/lib/post-again'
import { firstProblem, hasDraft, priceState } from '@/lib/post-composer'
import { placeKey, venueCreateFields } from '@/lib/venue'
import {
  GIG_CATEGORIES,
  CATEGORY_LABELS,
  COMPENSATION_TYPE_LABELS,
  PAYMENT_LABELS,
  PAYMENT_METHODS,
  TIMING_LABELS,
  formatClock,
  formatDayLabel,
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
  POST_GIG_TUTORIAL_STEPS,
  VOICE_TO_GIG_TUTORIAL_STEPS,
} from '@/components/feature-tutorial-modal'

const chip = 'min-h-10 rounded-xl border px-3 py-1 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50'
const chipOn = 'border-primary bg-primary-soft text-[var(--accent-ink)]'
const chipOff = 'border-border bg-card text-foreground hover:border-foreground/30'

const MAX_IMAGES = 4

type GigImage = { id: string; url: string; file?: File }

/** Posting like on Facebook: words on a color or a photo, with the price always in view. The rest has defaults and opens in pop-ups. */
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
  const category = pickedCategory ?? guessCategory(title) ?? guessCategory(description) ?? 'OTHER'
  const [compensationType, setCompensationType] = useState<CompensationType>('FIXED')
  const [amount, setAmount] = useState('')
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>(['CASH'])
  const { ensurePhone, phoneGate } = usePhoneGate()
  const [timing, setTiming] = useState<JobTiming>('URGENT')
  const [scheduledAt, setScheduledAt] = useState('')
  const [duration, setDuration] = useState('')
  const [images, setImages] = useState<GigImage[]>([])
  // Null until picked by hand; until then the category decides the color.
  const [look, setLook] = useState<CardLook>(NO_LOOK)
  const [isNegotiable, setIsNegotiable] = useState(false)
  const [sheet, setSheet] = useState<'place' | 'time' | 'more' | null>(null)
  const [askDiscard, setAskDiscard] = useState(false)
  const keyboardInset = useKeyboardInset()
  const homePin: Pin | null = user?.homeLat != null && user?.homeLng != null
    ? { lat: user.homeLat, lng: user.homeLng }
    : null
  // Null until the user chooses; inside it, undefined = not chosen yet and null = no fixed place.
  const [venuePick, setVenuePick] = useState<{ pin: Pin | null | undefined } | null>(null)
  const venue: Pin | null | undefined = venuePick ? venuePick.pin : (homePin ?? undefined)
  const [saveAsHome, setSaveAsHome] = useState(true)
  const { landmark, setLandmark, remember: rememberLandmark } = useLandmark(placeKey(venue, homePin, saveAsHome))
  const saveHomePin = useSaveHomePin()
  const [showErrors, setShowErrors] = useState(false)
  const [isFormDisabled, setPosting] = useState(false)
  const lock = useRef(false) // flips at once so a double click cannot post twice
  const [rawVoiceDraft, setRawVoiceDraft] = useState<{ title: string; description: string } | null>(null)
  const [isPolishingVoiceText, setIsPolishingVoiceText] = useState(false)
  const [voicePolishUnavailable, setVoicePolishUnavailable] = useState(false)
  const voicePolishRequestRef = useRef(0)
  const speechRecognitionSupported = isSpeechRecognitionSupported()

  const amountNum = amount.trim() === '' ? NaN : Number(amount)
  // Admin-configurable floor (System Settings → Gig Settings), default ₱20.
  const minGigAmount = systemSettings?.minGigRate ?? 20
  const price = priceState(amount, minGigAmount)

  const nowManila = new Date()
  const manilaParts = getManilaDateTimeParts(nowManila)
  const pad = (n: number) => String(n).padStart(2, '0')
  const minDateTimeLocal = `${manilaParts.year}-${pad(manilaParts.month)}-${pad(manilaParts.day)}T${pad(manilaParts.hour)}:${pad(manilaParts.minute)}`

  const errors = {
    title: title.trim().length < 5 ? t('Give your gig a short, clear title.') : null,
    amount: price !== 'ok',
    venue: venue === undefined ? t('Choose where the work happens, or pick No fixed place.') : null,
    schedule: timing === 'SCHEDULED' && !scheduledAt ? t('Pick a date and time.') : null,
    pastDate: timing === 'SCHEDULED' && scheduledAt && scheduledAt < minDateTimeLocal ? t('Cannot schedule a gig in the past.') : null,
    payment: paymentMethods.length === 0 ? t('Choose at least one payment method.') : null,
  }
  const problem = firstProblem(errors)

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
    // A spoken barangay that is not theirs: the work is not at home, so ask for the pin.
    if (draft.locationKey && draft.locationKey !== defaultLocationKey(user)) setVenuePick({ pin: undefined })
    if (draft.landmark) setLandmark(draft.landmark)
    if (draft.compensationType) setCompensationType(draft.compensationType)
    if (draft.duration) setDuration(draft.duration)
    if (draft.images) setImages(draft.images.map((url) => ({ id: url, url })))
    if (draft.cardColor !== undefined || draft.cardDesign !== undefined) setLook({ color: draft.cardColor ?? null, design: draft.cardDesign ?? null })
    if (draft.venue !== undefined) {
      setVenuePick({ pin: draft.venue })
      // The old gig may have been at someone else's place: never make it the home pin unless ticked.
      setSaveAsHome(false)
    }
    setSheet(null)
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
    const removed = images[index]
    if (removed?.file) {
      URL.revokeObjectURL(removed.url)
    }
    setImages((prev) => prev.filter((_, i) => i !== index))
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
    if (problem) {
      setShowErrors(true)
      if (problem === 'title' || problem === 'amount') document.getElementById(problem)?.focus()
      else setSheet(problem === 'venue' ? 'place' : problem === 'payment' ? 'more' : 'time')
      return
    }
    lock.current = true
    try {
      if (!(await ensurePhone())) return
      setPosting(true)
      const job = await api.jobs.create({
        title: title.trim(),
        category,
        description: gigDescription(title, description),
        compensationType,
        amount: amountNum,
        paymentMethods,
        landmark: landmark.trim(),
        ...venueCreateFields(venue),
        timing,
        scheduledAt: timing === 'SCHEDULED' ? manilaDateTimeInputToApi(scheduledAt) : null,
        estimatedDuration: duration.trim() || null,
        images: await resolveImageUrls(),
        cardColor: look.color ?? undefined,
        cardDesign: look.design ?? undefined,
        isNegotiable,
      })
      toast.success(t('Gig posted'), { description: t('Your gig is live on Explore for part-timers to discover.') })
      rememberLandmark()
      await saveHomePin(venue ?? null, saveAsHome)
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

  /** The X, the dark area and Escape all come here. */
  function requestClose() {
    if (isFormDisabled || askDiscard) return
    if (hasDraft({ title, description, amount, photos: images.length })) setAskDiscard(true)
    else closeModal()
  }

  const err = (key: Exclude<keyof typeof errors, 'amount'>) =>
    showErrors && errors[key] ? (
      <p className="text-[13px] font-semibold text-destructive-ink" role="alert">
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

  const isHome = Boolean(venue && homePin && venue.lat === homePin.lat && venue.lng === homePin.lng)
  const placeLabel = venue === undefined ? t('Place required') : venue === null ? t('No fixed place') : isHome ? t('Home') : landmark.trim() || venue.label || t('Pinned place')
  // Short, so it shows whole beside the place: "Today, 7:30 AM" or "Jan 5, 7:30 AM", without the weekday.
  const timeLabel = timing === 'SCHEDULED' && scheduledAt ? `${formatDayLabel(scheduledAt).replace(/^\w+, /, '')}, ${formatClock(scheduledAt)}` : TIMING_LABELS[timing]
  const hasPhotos = images.length > 0
  const moreSummary = [
    title.trim() || pickedCategory ? CATEGORY_LABELS[category] : null,
    COMPENSATION_TYPE_LABELS[compensationType],
    isNegotiable ? t('Negotiable rate') : t('Fixed price'),
    ...paymentMethods.map((m) => PAYMENT_LABELS[m]),
    duration.trim(),
  ].filter(Boolean).join(' · ')
  const closeSheet = () => setSheet(null)

  return (
    <>
      <BottomSheetModal isOpen bare onClose={requestClose} title={t('Post a gig')} keyboardInset={keyboardInset} className="h-[86dvh] max-h-[86dvh]">
        <ComposerHeader onClose={requestClose} disabled={isFormDisabled}>
          {user ? (
            <Button type="submit" form="post-gig-form" variant="pill" aria-label={isFormDisabled ? undefined : t('Post gig')} className={cn('px-5', problem && 'opacity-50')} disabled={isFormDisabled}>
              {isFormDisabled ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {isFormDisabled ? t('Posting…') : t('Post')}
            </Button>
          ) : null}
        </ComposerHeader>
        <RequireAuth title={t('Log in to post a gig')}>
          {user ? (
            <form id="post-gig-form" onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
              <div className="no-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto pt-3 pb-3">
                <div className="flex items-center gap-3 px-4">
                  <UserAvatar user={user} className="size-11.5" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="truncate font-bold">{user.fullName}</p>
                    <div className="flex gap-1.5">
                      <ComposerChip icon={MapPin} name={t('Change place')} label={placeLabel} bad={showErrors && Boolean(errors.venue)} disabled={isFormDisabled} onClick={() => setSheet('place')} />
                      <ComposerChip whole icon={Clock} name={t('When?')} label={timeLabel} bad={showErrors && Boolean(errors.schedule || errors.pastDate)} disabled={isFormDisabled} onClick={() => setSheet('time')} />
                    </div>
                  </div>
                </div>

                <GigWords value={title} onChange={setTitle} look={look} category={category} plain={hasPhotos} invalid={showErrors && Boolean(errors.title)} disabled={isFormDisabled} onDone={() => document.getElementById('amount')?.focus()} />
                <div className="px-4 empty:hidden">{err('title')}</div>
                {hasPhotos ? (
                  <ComposerPhotos urls={images.map((img) => img.url)} onRemove={removeImage} disabled={isFormDisabled} />
                ) : (
                  <LookStrip value={look} category={category} onChange={setLook} disabled={isFormDisabled} />
                )}

                {isPolishingVoiceText || voicePolishUnavailable || rawVoiceDraft ? (
                  <div className="flex flex-wrap items-center gap-3 px-4 text-xs text-muted-foreground">
                    {isPolishingVoiceText ? (
                      <span role="status" className="inline-flex items-center gap-1">
                        <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                        {t('Polishing text…')}
                      </span>
                    ) : voicePolishUnavailable ? (
                      <span role="status">{t('Using cleaned text')}</span>
                    ) : null}
                    {rawVoiceDraft ? (
                      <button type="button" disabled={isFormDisabled} className="min-h-8 font-medium underline underline-offset-2 hover:text-foreground" onClick={revertToRawVoiceText}>
                        {t('Revert to raw voice text')}
                      </button>
                    ) : null}
                  </div>
                ) : null}

                <button type="button" aria-label={`${t('Add more details')}. ${moreSummary}`} disabled={isFormDisabled} onClick={() => setSheet('more')} className="flex min-h-11 w-full items-center gap-2 px-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                  <span className="min-w-0 flex-1">
                    {description.trim() ? <span className="line-clamp-2 text-sm">{description.trim()}</span> : null}
                    <span className="block text-xs text-muted-foreground">{moreSummary}</span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </button>
                <p className="text-center text-xs text-muted-foreground">{t('Free to post. You choose who to hire.')}</p>
              </div>

              <PriceBox value={amount} onChange={setAmount} min={minGigAmount} state={price} hourly={compensationType === 'HOURLY'} error={showErrors && price !== 'ok'} disabled={isFormDisabled} />
              {/* Hidden while the phone keyboard is open, so the words and the price both fit. */}
              {keyboardInset ? null : (
                <div className="flex shrink-0 border-t border-border px-1.5 pt-0.5 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
                  <input
                    id="images"
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={onPickImages}
                    disabled={isFormDisabled}
                  />
                  <ComposerTool icon={Images} tint="text-success-ink" label={t('Photo')} disabled={isFormDisabled || images.length >= MAX_IMAGES} onClick={() => document.getElementById('images')?.click()} />
                  {speechRecognitionSupported ? <ComposerTool icon={Mic} tint="text-[var(--accent-ink)]" label={t('Say it')} disabled={isFormDisabled} onClick={() => openVoiceToGig(true)} /> : null}
                  <ComposerTool icon={Ellipsis} tint="text-muted-foreground" label={t('More')} disabled={isFormDisabled} onClick={() => setSheet('more')} />
                </div>
              )}
            </form>
          ) : null}
        </RequireAuth>
      </BottomSheetModal>

      <ComposerSheet open={sheet === 'place'} title={t('Location')} onClose={closeSheet}>
        {err('venue')}
        <VenuePinField hideTitle kind="gig" allowBlank homePin={homePin} value={venue} onChange={(pin) => setVenuePick({ pin })} saveAsHome={saveAsHome} onSaveAsHomeChange={setSaveAsHome} />
        <LandmarkInput id="landmark" label={t('Landmark')} value={landmark} onChange={setLandmark} />
      </ComposerSheet>

      <ComposerSheet open={sheet === 'time'} title={t('When?')} onClose={closeSheet}>
        <div className="grid grid-cols-3 gap-2">
          {(['URGENT', 'SCHEDULED', 'FLEXIBLE'] as const).map((when) => (
            <button key={when} type="button" aria-pressed={timing === when} onClick={() => setTiming(when)} className={cn(chip, 'px-2 text-xs', timing === when ? chipOn : chipOff)}>
              {TIMING_LABELS[when]}
            </button>
          ))}
        </div>
        {timing === 'SCHEDULED' ? (
          <ScheduledDateTime
            value={scheduledAt}
            onChange={setScheduledAt}
            aria-invalid={showErrors && Boolean(errors.schedule || errors.pastDate)}
            error={(showErrors && (errors.schedule || errors.pastDate)) || undefined}
          />
        ) : null}
      </ComposerSheet>

      <ComposerSheet open={sheet === 'more'} title={t('Add more details')} onClose={closeSheet}>
        <div className="space-y-1.5">
          <Label htmlFor="description">{t('Details')}</Label>
          <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t('Ano ang kailangan, gaano kalaki, may kailangan bang dalhin?')} rows={4} maxLength={2000} className="bg-card" />
        </div>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">{t('Category')}</legend>
          <div className="grid grid-cols-2 gap-2">
            {GIG_CATEGORIES.map((c) => (
              <button key={c} type="button" aria-pressed={category === c} onClick={() => setPickedCategory(c)} className={cn(chip, 'text-left', category === c ? chipOn : chipOff)}>
                {CATEGORY_LABELS[c]}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">{t('Pay type')}</legend>
          <div className="grid grid-cols-2 gap-2">
            {(['FIXED', 'HOURLY'] as const).map((type) => (
              <button
                key={type}
                type="button"
                aria-pressed={compensationType === type}
                onClick={() => !isFormDisabled && setCompensationType(type)}
                className={cn(chip, compensationType === type ? chipOn : chipOff)}
                disabled={isFormDisabled}
              >
                {COMPENSATION_TYPE_LABELS[type]}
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
        <fieldset className="space-y-2">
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
        <div className="flex flex-wrap gap-2">
          <FeatureTutorialModal tutorialId="post-gig" title={t('Posting a Gig')} description={t('A quick guide to creating and publishing your gig.')} steps={POST_GIG_TUTORIAL_STEPS} />
          {speechRecognitionSupported ? (
            <FeatureTutorialModal tutorialId="voice-to-gig" title={t('Voice-to-Gig')} description={t('Create a gig with your voice.')} steps={VOICE_TO_GIG_TUTORIAL_STEPS} triggerLabel={t('How Voice-to-Gig works')} triggerIcon={HelpCircle} />
          ) : null}
        </div>
      </ComposerSheet>

      <ConfirmDialog open={askDiscard} onOpenChange={setAskDiscard} title={t('Discard this gig?')} description={t('What you typed and added will be removed.')} confirmLabel={t('Discard')} cancelLabel={t('Keep editing')} intent="destructive" onConfirm={closeModal} />
      {phoneGate}
    </>
  )
}
