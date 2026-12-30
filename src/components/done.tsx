import { t } from '@/lib/t'
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ComponentProps, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Check, Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal'
import { addBusyButton, closeBig, currentBig, currentMessage, forgetRow, hideMessage, isLeaving, subscribeDone } from '@/lib/done'
import { cn } from '@/lib/utils'

/** Tick in a circle: theme colour when something was done, gray when something was cancelled or removed. */
function DoneTick({ gone, className }: { gone?: boolean; className?: string }) {
  return (
    <span aria-hidden="true" className={cn('done-pop flex size-[30px] shrink-0 items-center justify-center rounded-full', gone ? 'bg-[#64748b] text-white' : 'bg-[var(--accent-primary)] text-[var(--accent-foreground)]', className)}>
      <Check className="done-draw size-[66%]" strokeWidth={3.5} />
    </span>
  )
}

/** The icon of a working button: a spinner, then a tick once done() is called. */
export function BusyIcon({ className }: { className?: string }) {
  const [ticked, setTicked] = useState(false)
  useEffect(() => addBusyButton(() => setTicked(true)), [])
  return ticked
    ? <Check className={cn('busy-icon done-draw', className)} strokeWidth={3.5} role="img" aria-label={t('Done')} />
    : <Loader2 className={cn('busy-icon animate-spin', className)} aria-hidden="true" />
}

let lastTapped = ''

/** For cards where one `busy` covers several buttons: only the tapped one shows the spinner and the tick. */
export function BusyButton({ busy, disabled, onClick, children, ...props }: ComponentProps<typeof Button> & { busy: boolean }) {
  const id = useId()
  return (
    <Button {...props} disabled={busy || disabled} onClick={(event) => { lastTapped = id; onClick?.(event) }}>
      {busy && lastTapped === id ? <BusyIcon /> : null}
      {children}
    </Button>
  )
}

/** A list row (li) that fades away once done() says it was deleted. */
export function FadeRow({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLLIElement>(null)
  const gone = useSyncExternalStore(subscribeDone, () => isLeaving(id))
  useEffect(() => {
    const row = ref.current
    if (!gone || !row) return
    row.style.transition = 'opacity 260ms, transform 260ms'
    row.style.opacity = '0'
    row.style.transform = 'scale(0.96)'
    row.style.pointerEvents = 'none'
  }, [gone])
  useEffect(() => () => forgetRow(id), [id])
  return <li ref={ref} className={className}>{children}</li>
}

/** Draws the short message and the big pop-up. Mounted once, at the root of the app. */
export function DoneHost() {
  const message = useSyncExternalStore(subscribeDone, currentMessage)
  const big = useSyncExternalStore(subscribeDone, currentBig)
  return (
    <>
      {createPortal(
        <div role="status" className="pointer-events-none fixed inset-x-0 bottom-[calc(84px+env(safe-area-inset-bottom))] z-[100] mx-auto w-full max-w-md px-3">
          {message ? (
            <div key={message.id} data-done={message.gone ? 'gone' : 'ok'} className="done-up pointer-events-auto flex min-h-14 items-center rounded-[18px] border border-white/15 bg-[#0d1424] text-white shadow-float">
              <div className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pr-2 pl-3.5" onClick={hideMessage}>
                <DoneTick gone={message.gone} />
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] leading-snug font-bold">{message.title}</p>
                  {message.description ? <p className="text-[13px] leading-snug text-slate-300">{message.description}</p> : null}
                </div>
              </div>
              {message.action ? (
                <button type="button" className="min-h-12 shrink-0 rounded-xl px-4 text-sm font-extrabold text-[color-mix(in_srgb,var(--accent-primary)_60%,white)] outline-none focus-visible:ring-2 focus-visible:ring-white" onClick={() => { hideMessage(); message.action?.onPress() }}>
                  {message.action.label}
                </button>
              ) : null}
            </div>
          ) : null}
        </div>,
        document.body,
      )}
      {big ? (
        <BottomSheetModal key={big.id} isOpen onClose={closeBig} title={big.title} bare className="done-sheet">
          <div data-done="big" className="flex flex-col items-center overflow-y-auto px-5 pt-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-center">
            <Button variant="ghost" size="icon" className="absolute top-2 right-2 size-11 text-muted-foreground" aria-label={t('Close')} onClick={closeBig}><X className="size-5" aria-hidden="true" /></Button>
            <DoneTick className="size-24" />
            <p className="mt-4 text-[22px] leading-tight font-extrabold">{big.title}</p>
            {big.description ? <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{big.description}</p> : null}
            {big.action ? <Button className="mt-5 h-12 w-full font-bold" onClick={() => { closeBig(); big.action?.onPress() }}>{big.action.label}</Button> : null}
            <Button variant="outline" className="mt-2.5 h-12 w-full font-bold" onClick={closeBig}>{t('Done')}</Button>
          </div>
        </BottomSheetModal>
      ) : null}
    </>
  )
}
