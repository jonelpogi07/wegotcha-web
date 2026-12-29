import { t } from '@/lib/t'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Ellipsis } from 'lucide-react'
import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export type MoreItem = { label: string; icon: React.ElementType; onClick: () => void; destructive?: boolean }

/** The "⋯" button of a post or a chat, and the list it opens. Works inside a card that is itself a link. */
export function MoreMenu({ title, items, className }: { title: string; items: MoreItem[]; className?: string }) {
  const [open, setOpen] = useState(false)
  if (items.length === 0) return null
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        className={cn('size-11 shrink-0 p-0 text-muted-foreground', className)}
        aria-haspopup="dialog"
        aria-label={t('More options for {0}', title)}
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          setOpen(true)
        }}
      >
        <Ellipsis className="size-5" aria-hidden="true" />
      </Button>
      {open ? createPortal(
        // Clicks in the sheet still reach the card through React, so they stop here.
        <div onClick={(event) => event.stopPropagation()}>
          <BottomSheetModal isOpen onClose={() => setOpen(false)} title={title}>
            <ul className="flex flex-col p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
              {items.map(({ label, icon: Icon, onClick, destructive }) => (
                <li key={label}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false)
                      onClick()
                    }}
                    className={cn('flex min-h-12 w-full items-center gap-3.5 rounded-xl px-3 text-left font-semibold outline-none hover:bg-secondary focus-visible:bg-secondary', destructive && 'text-destructive-ink')}
                  >
                    <Icon className="size-5.5 shrink-0" aria-hidden="true" />
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </BottomSheetModal>
        </div>,
        document.body,
      ) : null}
    </>
  )
}
