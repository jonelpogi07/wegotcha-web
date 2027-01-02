import { t } from '@/lib/t'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useBlocker, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Ellipsis, Images, Mic } from 'lucide-react'
import { BrandLoader } from '@/components/brand-loader'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { VoiceToGigSheet, isSpeechRecognitionSupported } from '@/components/explore/voice-to-gig-sheet'
import { PageHeader } from '@/components/layout/app-shell'
import { LandmarkInput } from '@/components/location/landmark-input'
import { VenuePinField } from '@/components/location/venue-pin-field'
import { ComposerHeader, ComposerPhotos, ComposerSheet, ComposerTool, GigWords, LookStrip, PriceBox } from '@/components/post-job/composer-parts'
import { ComposerWho, MoreRow, MoreSheet, WhenSheet } from '@/components/post-job/form-sheets'
import { RequireAuth } from '@/components/require-auth'
import { Button } from '@/components/ui/button'
import type { PostJobModalDraft } from '@/context/PostJobModalContext'
import { useRefreshAll } from '@/hooks/use-api'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useGoBack } from '@/hooks/use-go-back'
import { useKeyboardInset } from '@/hooks/use-keyboard-inset'
import { useSystemSettings } from '@/hooks/use-system-settings'
import { useAuth } from '@/lib/auth'
import { usesCardColor, type CardLook } from '@/lib/card-color'
import { manilaDateTimeInputToApi, toManilaDateTimeInput } from '@/lib/date-time'
import { CATEGORY_LABELS, COMPENSATION_TYPE_LABELS, PAYMENT_LABELS, formatPeso } from '@/lib/format'
import { guessCategory } from '@/lib/gig-guess'
import { gigDescription, postAgainFields } from '@/lib/post-again'
import { firstProblem, priceState } from '@/lib/post-composer'
import { isDirectBooking, isServiceBooking } from '@/lib/service-booking'
import { uploadGigImage } from '@/lib/upload'
import { photoUrls } from '@/lib/photo-limits'
import { cn } from '@/lib/utils'
import { venueEditFields } from '@/lib/venue'
import { api, polishGigText } from '@/services/api'
import type { CompensationType, JobCategory, JobPostDTO, JobTiming, PaymentMethod, Pin, UserDTO } from '@/types'
import { done as tellDone } from '@/lib/done'
import { BusyIcon } from '@/components/done'

const MAX_IMAGES = 4

type GigImage = { id: string; url: string; file?: File }

/** Edit a posted gig on the same screen it was posted with, already filled in. */
export function EditJobPage() {
  const { id } = useParams()
  const jobId = Number(id)
  const navigate = useNavigate()
  const { user, isLoading: authLoading } = useAuth()
  const [job, setJob] = useState<JobPostDTO | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const load = useCallback(() => {
    setJob(null)
    setIsLoading(true)
    api.jobs
      .getById(jobId)
      .then(setJob)
      .catch(() => undefined)
      .finally(() => setIsLoading(false))
  }, [jobId])

  useEffect(() => {
    if (Number.isFinite(jobId)) load()
    else navigate('/explore')
  }, [jobId, navigate, load])

  useDocumentTitle(job?.title ? t('Edit: {0}', job.title) : t('Edit Gig'))

  useEffect(() => {
    if (!isLoading && !authLoading && job && user && user.id !== job.poster.id) navigate(`/jobs/${jobId}`, { replace: true })
  }, [isLoading, authLoading, job, user, jobId, navigate])

  if (!isLoading && !authLoading && job && user?.id === job.poster.id) return <EditForm key={job.id} job={job} user={user} />

  // The bottom tabs are hidden here, so every other state needs its own way back.
  return (
    <>
      <PageHeader title={t('Edit gig')} backTo={`/jobs/${jobId}`} />
      {isLoading || authLoading ? (
        <div className="flex flex-1 items-center justify-center" role="status">
          <BrandLoader />
          <span className="sr-only">{t('Loading gig')}</span>
        </div>
      ) : (
        <RequireAuth title={t('Log in to edit this gig')}>
          {job ? null : (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
              <p role="alert">{t('Could not load gig')}</p>
              <Button className="h-11" onClick={load}>{t('Try again')}</Button>
            </div>
          )}
        </RequireAuth>
      )}
    </>
  )
}

function EditForm({ job, user }: { job: JobPostDTO; user: UserDTO }) {
  const navigate = useNavigate()
  const goBack = useGoBack(`/jobs/${job.id}`)
  const refreshAll = useRefreshAll()
  const { data: systemSettings } = useSystemSettings()
  const keyboardInset = useKeyboardInset()
  const homePin: Pin | null = user.homeLat != null && user.homeLng != null ? { lat: user.homeLat, lng: user.homeLng } : null

  const [saved] = useState(() => ({ ...postAgainFields(job), at: toManilaDateTimeInput(job.scheduledAt) }))
  const [title, setTitle] = useState(saved.title)
  const [pickedCategory, setPickedCategory] = useState<JobCategory | null>(saved.category)
  const [description, setDescription] = useState(saved.description)
  const category = pickedCategory ?? guessCategory(title) ?? guessCategory(description) ?? 'OTHER'
  const [compensationType, setCompensationType] = useState<CompensationType>(saved.compensationType)
  const [amount, setAmount] = useState(saved.amount)
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>(saved.paymentMethods)
  const [landmark, setLandmark] = useState(saved.landmark)
  const [venue, setVenue] = useState<Pin | null | undefined>(saved.venue)
  const [venueTouched, setVenueTouched] = useState(false)
  const [timing, setTiming] = useState<JobTiming>(saved.timing)
  const [scheduledAt, setScheduledAt] = useState(saved.at)
  const [duration, setDuration] = useState(saved.duration)
  const [isNegotiable, setIsNegotiable] = useState(saved.isNegotiable)
  const [look, setLook] = useState<CardLook>({ color: saved.cardColor, design: saved.cardDesign })
  const [images, setImages] = useState<GigImage[]>(() => saved.images.map((url) => ({ id: url, url })))
  const sentPhotos = useRef(new Map<string, string>())
  const [sheet, setSheet] = useState<'place' | 'time' | 'more' | null>(null)
  const [voiceOpen, setVoiceOpen] = useState(false)
  const [showErrors, setShowErrors] = useState(false)
  const [saving, setSaving] = useState(false)
  const lock = useRef(false)

  const now = JSON.stringify([title, pickedCategory, description, compensationType, amount, paymentMethods, landmark, venue, timing, scheduledAt, duration, isNegotiable, look, images.map((img) => img.id)])
  const [before] = useState(now)
  const done = useRef(false)
  // The X, the phone's back button and links all ask before typed changes are lost.
  const blocker = useBlocker(({ currentLocation, nextLocation }) => now !== before && !done.current && currentLocation.pathname !== nextLocation.pathname)

  // Previews live until the page closes.
  const imagesRef = useRef(images)
  imagesRef.current = images
  useEffect(() => () => imagesRef.current.forEach((img) => img.file && URL.revokeObjectURL(img.url)), [])

  const fixedPrice = isDirectBooking(job)
  const minGigAmount = systemSettings?.minGigRate ?? 20
  // A price that was not touched is sent back as it was, even one under today's minimum.
  const samePrice = fixedPrice || amount === saved.amount
  const price = samePrice ? 'ok' : priceState(amount, minGigAmount)
  const errors = {
    title: title.trim().length < 5 ? t('Give your gig a short, clear title.') : null,
    amount: price !== 'ok',
    venue: venue === undefined ? t('Choose where the work happens, or pick No fixed place.') : null,
    schedule: timing === 'SCHEDULED' && !scheduledAt ? t('Pick a date and time.') : null,
    pastDate: timing === 'SCHEDULED' && scheduledAt && scheduledAt < toManilaDateTimeInput(new Date()) ? t('Cannot schedule a gig in the past.') : null,
    payment: paymentMethods.length === 0 ? t('Choose at least one payment method.') : null,
  }
  const problem = firstProblem(errors)
  const err = (key: Exclude<keyof typeof errors, 'amount'>) =>
    showErrors && errors[key] ? <p className="text-[13px] font-semibold text-destructive-ink" role="alert">{errors[key]}</p> : null

  function onPickImages(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget
    const files = Array.from(input.files ?? [])
    input.value = ''
    const remaining = MAX_IMAGES - images.length
    if (files.length > remaining) toast.error(t('Only {0} photos allowed. Extra files were skipped.', MAX_IMAGES))
    const added = files.slice(0, remaining).map((file) => ({ id: crypto.randomUUID(), url: URL.createObjectURL(file), file }))
    setImages((prev) => [...prev, ...added])
  }

  function removeImage(index: number) {
    const removed = images[index]
    if (removed?.file) URL.revokeObjectURL(removed.url)
    setImages((prev) => prev.filter((_, i) => i !== index))
  }

  function applyVoiceDraft(draft: PostJobModalDraft) {
    setTitle(draft.title)
    setDescription(draft.description)
    if (draft.amount) setAmount(draft.amount)
    if (draft.paymentMethods) setPaymentMethods(draft.paymentMethods)
    if (draft.timing) setTiming(draft.timing)
    if (draft.scheduledAt) setScheduledAt(draft.scheduledAt)
    if (draft.isNegotiable !== undefined) setIsNegotiable(draft.isNegotiable)
    if (draft.landmark) setLandmark(draft.landmark)
    // Better wording when it arrives, unless the text was edited meanwhile. Without it the spoken words stay.
    void polishGigText({ title: draft.title, details: draft.description })
      .then((polished) => {
        setTitle((current) => (current === draft.title ? polished.title : current))
        setDescription((current) => (current === draft.description ? polished.details : current))
      })
      .catch(() => undefined)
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
    setSaving(true)
    try {
      await api.jobs.update(job.id, {
        title: title.trim(),
        category,
        description: gigDescription(title, description),
        compensationType,
        amount: samePrice ? job.amount : Number(amount),
        paymentMethods,
        landmark: landmark.trim(),
        timing,
        scheduledAt: timing === 'SCHEDULED' ? manilaDateTimeInputToApi(scheduledAt) : null,
        estimatedDuration: duration.trim() || null,
        images: await photoUrls(images, sentPhotos.current, uploadGigImage),
        cardColor: look.color ?? undefined,
        cardDesign: look.design ?? undefined,
        isNegotiable,
        ...venueEditFields(venueTouched, venue),
      })
      done.current = true
      await tellDone(t('Gig updated'))
      await refreshAll()
      navigate(`/jobs/${job.id}`, { replace: true })
    } catch (e) {
      toast.error(t('Could not update gig'), {
        description: e instanceof Error ? t(e.message) : t('Please review your details and try again.'),
      })
    } finally {
      lock.current = false
      setSaving(false)
    }
  }

  const hasPhotos = images.length > 0
  const colored = usesCardColor(job)
  const moreSummary = [
    CATEGORY_LABELS[category],
    ...(fixedPrice ? [] : [COMPENSATION_TYPE_LABELS[compensationType], isNegotiable ? t('Negotiable rate') : t('Fixed price')]),
    ...paymentMethods.map((m) => PAYMENT_LABELS[m]),
    duration.trim(),
  ].filter(Boolean).join(' · ')
  const closeSheet = () => setSheet(null)

  return (
    <>
      <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col bg-card pt-[env(safe-area-inset-top)]" style={{ paddingBottom: keyboardInset || undefined }}>
        <ComposerHeader title={isDirectBooking(job) ? t('Edit booking') : t('Edit gig')} onClose={goBack} disabled={saving}>
          <Button type="submit" variant="pill" className={cn('px-5', problem && 'opacity-50')} disabled={saving}>
            {saving ? <BusyIcon /> : null}
            {saving ? t('Saving…') : t('Save')}
          </Button>
        </ComposerHeader>
        <div className="no-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto pt-3 pb-3">
          <ComposerWho user={user} venue={venue} homePin={homePin} landmark={landmark} timing={timing} scheduledAt={scheduledAt} badPlace={showErrors && Boolean(errors.venue)} badTime={showErrors && Boolean(errors.schedule || errors.pastDate)} disabled={saving} onPlace={() => setSheet('place')} onTime={() => setSheet('time')} />
          <GigWords value={title} onChange={setTitle} look={look} category={category} plain={hasPhotos || !colored} invalid={showErrors && Boolean(errors.title)} disabled={saving} onDone={() => document.getElementById('amount')?.focus()} />
          <div className="px-4 empty:hidden">{err('title')}</div>
          {hasPhotos ? (
            <ComposerPhotos urls={images.map((img) => img.url)} onRemove={removeImage} disabled={saving} />
          ) : colored ? (
            <LookStrip value={look} category={category} onChange={setLook} disabled={saving} />
          ) : null}
          <MoreRow description={description} summary={moreSummary} disabled={saving} onClick={() => setSheet('more')} />
        </div>

        {fixedPrice ? (
          <div className="mx-3.5 my-2.5 rounded-2xl border border-border px-3.5 py-2.5">
            <p className="text-sm font-bold">{t('Fixed price')}</p>
            <p className="text-2xl font-extrabold">{formatPeso(job.amount)}</p>
            <p className="text-xs text-muted-foreground">{isServiceBooking(job) ? t("The service provider sets this price. It can't be changed.") : t('The price of a booking changes only when both of you agree. Send a new price instead.')}</p>
          </div>
        ) : (
          <PriceBox value={amount} onChange={setAmount} min={minGigAmount} state={price} hourly={compensationType === 'HOURLY'} error={showErrors && price !== 'ok'} errorText={t('Enter an amount of at least ₱{0}.', minGigAmount)} disabled={saving} />
        )}
        {/* Hidden while the phone keyboard is open, so the words and the price both fit. */}
        {keyboardInset ? null : (
          <div className="flex shrink-0 border-t border-border px-1.5 pt-0.5 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
            <input
              id="edit-images"
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={onPickImages}
              disabled={saving}
            />
            <ComposerTool icon={Images} tint="text-success-ink" label={t('Photo')} disabled={saving || images.length >= MAX_IMAGES} onClick={() => document.getElementById('edit-images')?.click()} />
            {colored && isSpeechRecognitionSupported() ? <ComposerTool icon={Mic} tint="text-[var(--accent-ink)]" label={t('Say it')} disabled={saving} onClick={() => setVoiceOpen(true)} /> : null}
            <ComposerTool icon={Ellipsis} tint="text-muted-foreground" label={t('More')} disabled={saving} onClick={() => setSheet('more')} />
          </div>
        )}
      </form>

      <ComposerSheet open={sheet === 'place'} title={t('Location')} onClose={closeSheet}>
        {err('venue')}
        {job.applicantCount > 0 ? (
          <p className="text-sm text-muted-foreground">{t('The exact place can\'t change once someone has applied.')}</p>
        ) : (
          <VenuePinField
            hideTitle
            kind="gig"
            allowBlank
            hideSaveHome
            homePin={homePin}
            value={venue}
            onChange={(pin) => {
              setVenue(pin)
              setVenueTouched(true)
            }}
            saveAsHome={false}
            onSaveAsHomeChange={() => {}}
          />
        )}
        <LandmarkInput id="landmark" label={t('Landmark')} value={landmark} onChange={setLandmark} />
      </ComposerSheet>
      <WhenSheet open={sheet === 'time'} onClose={closeSheet} timing={timing} onTiming={setTiming} scheduledAt={scheduledAt} onScheduledAt={setScheduledAt} error={(showErrors && (errors.schedule || errors.pastDate)) || null} />
      <MoreSheet open={sheet === 'more'} onClose={closeSheet} description={description} onDescription={setDescription} category={category} onCategory={setPickedCategory} pay={fixedPrice ? null : { type: compensationType, onType: setCompensationType, negotiable: isNegotiable, onNegotiable: setIsNegotiable }} methods={paymentMethods} onMethods={setPaymentMethods} methodsError={err('payment')} duration={duration} onDuration={setDuration} />
      <VoiceToGigSheet open={voiceOpen} autoStart submitLabel={t('Use these words')} onOpenChange={setVoiceOpen} onContinue={applyVoiceDraft} />
      <ConfirmDialog open={blocker.state === 'blocked'} onOpenChange={(open) => { if (!open) blocker.reset?.() }} title={t('Discard your changes?')} description={t('The gig stays as it was.')} confirmLabel={t('Discard')} cancelLabel={t('Keep editing')} intent="destructive" onConfirm={() => blocker.proceed?.()} />
    </>
  )
}
