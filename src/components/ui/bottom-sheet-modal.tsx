import { t } from '@/lib/t'
import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

interface BottomSheetModalProps {
  isOpen: boolean
  onClose: () => void
  children: React.ReactNode
  title?: string
  /** A small button beside the X, such as Share. The title then sits on the left to leave it room. */
  action?: React.ReactNode
  className?: string
  /** No title row: the content draws its own, with a close button. The title is still read out. */
  bare?: boolean
  /** Height covered by the phone keyboard; the sheet then sits above it. */
  keyboardInset?: number
}

// Open sheets, oldest first: Escape closes only the one on top.
const openSheets: object[] = []

export function BottomSheetModal({ isOpen, onClose, children, title, action, className, bare = false, keyboardInset = 0 }: BottomSheetModalProps) {
  const titleId = useId()
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  useEffect(() => {
    if (!isOpen) return
    const sheet = {}
    openSheets.push(sheet)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || openSheets[openSheets.length - 1] !== sheet) return
      event.stopPropagation()
      onCloseRef.current()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      openSheets.splice(openSheets.indexOf(sheet), 1)
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby={title && !bare ? titleId : undefined} aria-label={bare ? title : undefined}>
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-xs transition-opacity duration-200"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="fixed inset-x-0 bottom-0 z-50 flex flex-col max-h-[85dvh] overflow-hidden mx-auto w-full max-w-md" style={keyboardInset ? { bottom: keyboardInset, maxHeight: `calc(100dvh - ${keyboardInset}px)` } : undefined}>
        <div
          className={cn(
            'relative rounded-t-2xl border border-border bg-card text-card-foreground shadow-xl flex flex-col min-h-0 max-h-full overflow-hidden',
            className
          )}
        >
          {bare ? null : (
          <div className={cn('grid h-14 shrink-0 items-center gap-2 border-b border-border px-3', action ? 'grid-cols-[4px_minmax(0,1fr)_auto]' : 'grid-cols-[40px_minmax(0,1fr)_40px]')}>
            <span aria-hidden="true" />
            {title && (
              <h2 id={titleId} className={cn('col-start-2 truncate text-lg font-bold text-foreground', !action && 'text-center')}>
                {title}
              </h2>
            )}
            <div className="col-start-3 flex items-center gap-2">
            {action}
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="size-10 min-h-[40px] min-w-[40px] shrink-0 rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:bg-muted/80"
              aria-label={t('Close')}
            >
              <X className="size-5" aria-hidden="true" />
            </Button>
            </div>
          </div>
          )}
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}