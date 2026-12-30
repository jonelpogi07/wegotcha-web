import type { ReactNode } from 'react'
import { Check, CircleCheck, X, type LucideIcon } from 'lucide-react'
import { lookBackground } from '@/components/gig-media'
import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal'
import { Button } from '@/components/ui/button'
import { CARD_COLORS, CARD_DESIGNS, cardColor, cardDesign, coverTitleSize, type CardLook } from '@/lib/card-color'
import { oneLine, priceText, type priceState } from '@/lib/post-composer'
import { t } from '@/lib/t'
import { cn } from '@/lib/utils'
import type { JobCategory } from '@/types'

const focusRing = 'outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

/** X, title and the Post button. */
export function ComposerHeader({ title = t('Post a gig'), onClose, disabled, children }: { title?: string; onClose: () => void; disabled?: boolean; children?: ReactNode }) {
  return (
    <div className="flex h-14 shrink-0 items-center gap-1 border-b border-border pr-4 pl-2">
      <Button type="button" variant="ghost" size="icon" onClick={onClose} disabled={disabled} aria-label={t('Close')} className="size-11 shrink-0">
        <X className="size-6" aria-hidden="true" />
      </Button>
      <h2 className="min-w-0 flex-1 truncate text-lg font-extrabold">{title}</h2>
      {children}
    </div>
  )
}

/** Place and time under the poster's name, side by side on one line. */
export function ComposerChip({ icon: Icon, label, name, bad, whole, disabled, onClick }: { icon: LucideIcon; label: string; name: string; bad: boolean; /** Never cut short; the other one gives way. */ whole?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={`${name} ${label}`}
      disabled={disabled}
      onClick={onClick}
      className={cn('relative inline-flex min-h-7 min-w-0 items-center gap-1 rounded-lg border px-2 text-xs font-bold after:absolute after:-inset-y-2 after:inset-x-0', focusRing, whole && 'shrink-0', bad ? 'border-destructive-ink bg-card text-destructive-ink' : 'border-[var(--accent-border)] bg-primary-soft text-[var(--accent-ink)]')}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{label}</span>
    </button>
  )
}

/** The words, typed right on the color. With a photo the same box turns plain, so typing is never interrupted. */
export function GigWords({ value, onChange, look, category, plain, invalid, disabled, onDone }: {
  value: string
  onChange: (value: string) => void
  look: CardLook
  category: JobCategory
  /** True when a photo is shown instead of the color. */
  plain: boolean
  invalid: boolean
  disabled?: boolean
  onDone: () => void
}) {
  const color = cardColor(look.color, category)
  const text = cn('col-start-1 row-start-1 w-full border-0 bg-transparent p-0 leading-tight whitespace-pre-wrap [overflow-wrap:anywhere]', plain ? 'text-left font-semibold' : 'text-center font-extrabold')
  const style = { color: plain ? undefined : color.ink, fontSize: plain ? 18 : coverTitleSize(value) }
  return (
    <label htmlFor="title" className={cn('grid w-full cursor-text items-center', plain ? 'px-4 py-1' : 'aspect-[16/10] min-h-fit content-center px-7 py-6')} style={plain ? undefined : lookBackground(color, cardDesign(look.design))}>
      {/* Same text, unseen: it gives the typing box its height, so the words stay in the middle. */}
      <span aria-hidden="true" className={cn(text, 'invisible')} style={style}>{value || t('What do you need help with?')}{' '}</span>
      <textarea
        id="title"
        data-big-text
        rows={1}
        aria-label={t('What do you need help with?')}
        aria-invalid={invalid}
        value={value}
        maxLength={200}
        disabled={disabled}
        enterKeyHint="next"
        onChange={(e) => onChange(oneLine(e.target.value))}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
          e.preventDefault()
          onDone()
        }}
        placeholder={t('What do you need help with?')}
        className={cn(text, 'h-full resize-none overflow-hidden outline-none', plain ? 'placeholder:text-muted-foreground' : 'placeholder:text-current placeholder:opacity-70')}
        style={style}
      />
    </label>
  )
}

/** Designs and colors in one row that slides sideways. */
export function LookStrip({ value, category, onChange, disabled }: { value: CardLook; category: JobCategory; onChange: (look: CardLook) => void; disabled?: boolean }) {
  const chosen = cardColor(value.color, category)
  const design = cardDesign(value.design)
  const on = 'ring-offset-2 ring-offset-card aria-pressed:ring-2 aria-pressed:ring-foreground'
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="sr-only">{t('Design and color')}</legend>
      <div className="no-scrollbar flex items-center gap-2.5 overflow-x-auto px-4 py-1.5">
        {CARD_DESIGNS.map((d) => (
          <button key={d.id} type="button" aria-label={d.label} title={d.label} aria-pressed={d.id === design} onClick={() => onChange({ ...value, design: d.id })} className={cn('size-10 shrink-0 rounded-lg border border-border', focusRing, on)} style={lookBackground(chosen, d.id)} />
        ))}
        <span className="mx-0.5 h-7 w-px shrink-0 bg-border" aria-hidden="true" />
        {CARD_COLORS.map((color) => (
          <button key={color.id} type="button" aria-label={color.label} title={color.label} aria-pressed={color.id === chosen.id} onClick={() => onChange({ ...value, color: color.id })} className={cn('flex size-9 shrink-0 items-center justify-center rounded-full border border-border', focusRing, on)} style={{ backgroundColor: color.base, color: color.ink }}>
            {color.id === chosen.id ? <Check className="size-4" strokeWidth={3} aria-hidden="true" /> : null}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

/** The first photo big, the others in a row under it. */
export function ComposerPhotos({ urls, onRemove, disabled, aspect = 'aspect-[16/10]', bar }: { urls: string[]; onRemove: (index: number) => void; disabled?: boolean; aspect?: string; /** Drawn over the bottom of the first photo. */ bar?: ReactNode }) {
  const tile = (url: string, i: number) => (
    <div key={url} className={cn('relative min-w-0 overflow-hidden bg-secondary', i ? 'aspect-square' : cn(aspect, 'w-full'))}>
      <img src={url} alt={bar ? `${t('Photo')} ${i + 1}` : t('Gig photo {0}', i + 1)} className="size-full object-cover" />
      {i ? null : bar}
      <button type="button" disabled={disabled} onClick={() => onRemove(i)} aria-label={t('Remove photo {0}', i + 1)} className={cn('absolute top-2 right-2 flex size-8 items-center justify-center rounded-full bg-black/65 text-white after:absolute after:-inset-1.5 hover:bg-black/80', focusRing)}>
        <X className="size-4.5" aria-hidden="true" />
      </button>
    </div>
  )
  return (
    <div role="region" aria-label={t('Gig photos')} className="space-y-1">
      {urls.slice(0, 1).map(tile)}
      {urls.length > 1 ? <div className="grid grid-cols-3 gap-1">{urls.slice(1).map((url, i) => tile(url, i + 1))}</div> : null}
    </div>
  )
}

/** Always on screen, above the keyboard too: a gig cannot be posted without it. */
export function PriceBox({ value, onChange, min, state, hourly, error, errorText = t('Enter the price to post. Minimum ₱{0}.', min), service, disabled }: {
  value: string
  onChange: (value: string) => void
  min: number
  state: ReturnType<typeof priceState>
  hourly?: boolean
  /** True after Post was pressed without a valid price. */
  error: boolean
  errorText?: string
  /** The person's own price for a service: centavos allowed, no "total". */
  service?: boolean
  disabled?: boolean
}) {
  const ok = state === 'ok'
  return (
    <div className={cn('mx-3.5 my-2.5 rounded-2xl border-2 px-3.5 py-2 focus-within:ring-3 focus-within:ring-ring/40', error ? 'border-destructive-ink bg-card' : ok ? 'border-border bg-card' : 'border-[var(--accent-ink)] bg-primary-soft')}>
      <div className="flex min-h-6 items-center justify-between gap-2">
        <label htmlFor="amount" className="text-sm font-bold">
          <span aria-hidden="true">{service ? t('How much do you charge?') : t('How much will you pay?')}</span>
          <span className="sr-only">{t('Amount in pesos (required)')}</span>
        </label>
        {ok ? (
          <CircleCheck className="size-5.5 text-success-ink" aria-hidden="true" />
        ) : (
          <span aria-hidden="true" className={cn('rounded-full border px-2.5 text-xs leading-5 font-extrabold', error ? 'border-destructive-ink text-destructive-ink' : 'border-[var(--accent-ink)] text-[var(--accent-ink)]')}>{t('Required')}</span>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <span className="text-2xl font-extrabold text-muted-foreground" aria-hidden="true">₱</span>
        <input
          id="amount"
          data-big-text
          inputMode={service ? 'decimal' : 'numeric'}
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(service ? priceText(e.target.value) : e.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="0"
          required
          aria-invalid={error}
          aria-describedby={state === 'ok' ? undefined : 'amount-note'}
          disabled={disabled}
          className="h-11 min-w-0 flex-1 bg-transparent text-[28px] font-extrabold outline-none placeholder:text-muted-foreground"
        />
        {service ? null : <span className="text-sm font-semibold text-muted-foreground">{hourly ? '/ hour' : t('total')}</span>}
      </div>
      {error ? (
        <p id="amount-note" role="alert" className="text-[13px] font-bold text-destructive-ink">{errorText}</p>
      ) : state === 'low' ? (
        <p id="amount-note" className="text-[13px] font-semibold text-[var(--accent-ink)]">{t('Minimum ₱{0}', min)}</p>
      ) : null}
    </div>
  )
}

/** Photo, Say it, More. */
export function ComposerTool({ icon: Icon, tint, label, disabled, onClick }: { icon: LucideIcon; tint: string; label: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={cn('flex min-h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-bold hover:bg-muted disabled:opacity-40', focusRing)}>
      <Icon className={cn('size-5.5 shrink-0', tint)} aria-hidden="true" />
      <span className="truncate">{label}</span>
    </button>
  )
}

/** A pop-up that keeps what was chosen as it is chosen; Done only closes it. */
export function ComposerSheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  return (
    <BottomSheetModal isOpen={open} onClose={onClose} title={title}>
      <div className="no-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">{children}</div>
      <div className="shrink-0 border-t border-border px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Button type="button" className="h-12 w-full text-base font-bold" onClick={onClose}>{t('Done')}</Button>
      </div>
    </BottomSheetModal>
  )
}
