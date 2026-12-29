import type { ReactNode } from 'react'
import { ChevronRight, Clock, MapPin, RefreshCw } from 'lucide-react'
import { ComposerChip, ComposerSheet } from '@/components/post-job/composer-parts'
import { ScheduledDateTime } from '@/components/post-job/ScheduledDateTime'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ToggleSwitch } from '@/components/ui/toggle-switch'
import { UserAvatar } from '@/components/user-avatar'
import { CATEGORY_LABELS, COMPENSATION_TYPE_LABELS, GIG_CATEGORIES, PAYMENT_LABELS, PAYMENT_METHODS, TIMING_LABELS, formatClock, formatDayLabel } from '@/lib/format'
import { t } from '@/lib/t'
import { cn } from '@/lib/utils'
import type { CompensationType, JobCategory, JobTiming, PaymentMethod, Pin, UserDTO } from '@/types'

/** The parts Post a gig and Edit gig share under the words and the price. */

const chip = 'min-h-10 rounded-xl border px-3 py-1 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50'
const chipOn = 'border-primary bg-primary-soft text-[var(--accent-ink)]'
const chipOff = 'border-border bg-card text-foreground hover:border-foreground/30'

/** The poster with the place and time under the name. */
export function ComposerWho({ user, venue, homePin, landmark, timing, scheduledAt, badPlace, badTime, disabled, onPlace, onTime }: {
  user: UserDTO
  venue: Pin | null | undefined
  homePin: Pin | null
  landmark: string
  timing: JobTiming
  scheduledAt: string
  badPlace: boolean
  badTime: boolean
  disabled?: boolean
  onPlace: () => void
  onTime: () => void
}) {
  const isHome = Boolean(venue && homePin && venue.lat === homePin.lat && venue.lng === homePin.lng)
  const placeLabel = venue === undefined ? t('Place required') : venue === null ? t('No fixed place') : isHome ? t('Home') : landmark.trim() || venue.label || t('Pinned place')
  // Short, so it shows whole beside the place: "Today, 7:30 AM" or "Jan 5, 7:30 AM", without the weekday.
  const timeLabel = timing === 'SCHEDULED' && scheduledAt ? `${formatDayLabel(scheduledAt).replace(/^\w+, /, '')}, ${formatClock(scheduledAt)}` : TIMING_LABELS[timing]
  return (
    <div className="flex items-center gap-3 px-4">
      <UserAvatar user={user} className="size-11.5" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="truncate font-bold">{user.fullName}</p>
        <div className="flex gap-1.5">
          <ComposerChip icon={MapPin} name={t('Change place')} label={placeLabel} bad={badPlace} disabled={disabled} onClick={onPlace} />
          <ComposerChip whole icon={Clock} name={t('When?')} label={timeLabel} bad={badTime} disabled={disabled} onClick={onTime} />
        </div>
      </div>
    </div>
  )
}

/** The details typed so far and a one-line summary; opens the details pop-up. */
export function MoreRow({ description, summary, disabled, onClick }: { description: string; summary: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={`${t('Add more details')}. ${summary}`} disabled={disabled} onClick={onClick} className="flex min-h-11 w-full items-center gap-2 px-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
      <span className="min-w-0 flex-1">
        {description.trim() ? <span className="line-clamp-2 text-sm">{description.trim()}</span> : null}
        <span className="block text-xs text-muted-foreground">{summary}</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </button>
  )
}

export function WhenSheet({ open, onClose, timing, onTiming, scheduledAt, onScheduledAt, error }: {
  open: boolean
  onClose: () => void
  timing: JobTiming
  onTiming: (timing: JobTiming) => void
  scheduledAt: string
  onScheduledAt: (value: string) => void
  error: string | null
}) {
  return (
    <ComposerSheet open={open} title={t('When?')} onClose={onClose}>
      <div className="grid grid-cols-3 gap-2">
        {(['URGENT', 'SCHEDULED', 'FLEXIBLE'] as const).map((when) => (
          <button key={when} type="button" aria-pressed={timing === when} onClick={() => onTiming(when)} className={cn(chip, 'px-2 text-xs', timing === when ? chipOn : chipOff)}>
            {TIMING_LABELS[when]}
          </button>
        ))}
      </div>
      {timing === 'SCHEDULED' ? <ScheduledDateTime value={scheduledAt} onChange={onScheduledAt} aria-invalid={Boolean(error)} error={error ?? undefined} /> : null}
    </ComposerSheet>
  )
}

export function MoreSheet({ open, onClose, description, onDescription, category, onCategory, pay, methods, onMethods, methodsError, duration, onDuration, children }: {
  open: boolean
  onClose: () => void
  description: string
  onDescription: (text: string) => void
  category: JobCategory
  onCategory: (category: JobCategory) => void
  /** Null when a partner service sets the price. */
  pay: { type: CompensationType; onType: (type: CompensationType) => void; negotiable: boolean; onNegotiable: (on: boolean) => void } | null
  methods: PaymentMethod[]
  onMethods: (methods: PaymentMethod[]) => void
  methodsError: ReactNode
  duration: string
  onDuration: (text: string) => void
  children?: ReactNode
}) {
  return (
    <ComposerSheet open={open} title={t('Add more details')} onClose={onClose}>
      <div className="space-y-1.5">
        <Label htmlFor="description">{t('Details')}</Label>
        <Textarea id="description" value={description} onChange={(e) => onDescription(e.target.value)} placeholder={t('Ano ang kailangan, gaano kalaki, may kailangan bang dalhin?')} rows={4} maxLength={2000} className="bg-card" />
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t('Category')}</legend>
        <div className="grid grid-cols-2 gap-2">
          {GIG_CATEGORIES.map((c) => (
            <button key={c} type="button" aria-pressed={category === c} onClick={() => onCategory(c)} className={cn(chip, 'text-left', category === c ? chipOn : chipOff)}>
              {CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>
      </fieldset>
      {pay ? (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">{t('Pay type')}</legend>
          <div className="grid grid-cols-2 gap-2">
            {(['FIXED', 'HOURLY'] as const).map((type) => (
              <button key={type} type="button" aria-pressed={pay.type === type} onClick={() => pay.onType(type)} className={cn(chip, pay.type === type ? chipOn : chipOff)}>
                {COMPENSATION_TYPE_LABELS[type]}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between gap-3 pt-1">
            <span id="gig-negotiable-label" className="text-sm font-medium">{t('Negotiable rate')}</span>
            <ToggleSwitch aria-labelledby="gig-negotiable-label" checked={pay.negotiable} onChange={pay.onNegotiable} />
          </div>
          <div className="text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1"><RefreshCw className="size-3.5" aria-hidden="true" />{t('Open to counter-offers from Gigsters')}</span>
          </div>
        </fieldset>
      ) : null}
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t('Payment method')}</legend>
        <div className="grid grid-cols-3 gap-2">
          {PAYMENT_METHODS.map((m) => {
            const active = methods.includes(m)
            return (
              <button key={m} type="button" aria-pressed={active} onClick={() => onMethods(active ? methods.filter((x) => x !== m) : [...methods, m])} className={cn(chip, active ? chipOn : chipOff)}>
                {PAYMENT_LABELS[m]}
              </button>
            )
          })}
        </div>
        {methodsError}
      </fieldset>
      <div className="space-y-1.5">
        <Label htmlFor="duration">{t('Estimated duration (optional)')}</Label>
        <Input id="duration" value={duration} onChange={(e) => onDuration(e.target.value)} placeholder={t('e.g. 2-3 hours')} className="h-11 bg-card" />
      </div>
      {children}
    </ComposerSheet>
  )
}
