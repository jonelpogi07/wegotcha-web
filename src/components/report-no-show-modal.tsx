import { t } from '@/lib/t'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import type { NoShowReport } from '@/types'
import { BusyIcon } from '@/components/done'

const MAX_NOTE_LENGTH = 500

export function ReportNoShowModal({
  open,
  onOpenChange,
  who,
  onSubmit,
  loading,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Shown in the choices, already translated: Client, Gigster or Provider. */
  who: string
  onSubmit: (report: NoShowReport) => Promise<void>
  loading?: boolean
}) {
  const [kind, setKind] = useState<NoShowReport['kind']>('CANCELLED')
  const [note, setNote] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (open) {
      setKind('CANCELLED')
      setNote('')
    }
  }, [open])

  function autoResize() {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }

  useEffect(() => {
    if (open) autoResize()
  }, [open, note])

  if (!open) return null

  async function submit() {
    try {
      await onSubmit({ kind, note: note.trim() || undefined })
      onOpenChange(false)
      setNote('')
    } catch (e) {
      toast.error(t('Could not submit report'), { description: e instanceof Error ? e.message : t('Please try again.') })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('Report Cancelled / No-Show')}</DialogTitle>
          <DialogDescription>{t('Select a reason and optionally add a note.')}</DialogDescription>
        </DialogHeader>
        <div className="mt-4 flex flex-col gap-2" role="radiogroup">
          {([['CANCELLED', t('{0} Cancelled', who)], ['NO_SHOW', t('{0} No-Show', who)]] as const).map(([value, label]) => {
            const selected = kind === value
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setKind(value)}
                className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  selected
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                    : 'border-border bg-card text-foreground hover:border-[var(--accent-primary)]'
                }`}
              >
                <span>{label}</span>
                {selected ? (
                  <span className="rounded-full bg-[var(--accent-primary)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent-foreground)]">{t('Selected')}</span>
                ) : null}
              </button>
            )
          })}
        </div>
        <Textarea
          ref={textareaRef}
          className="mt-3 min-h-[110px] text-sm"
          rows={4}
          placeholder={t('Optional note. Only the admin can read it.')}
          value={note}
          showCount={false}
          onChange={(e) => {
            const v = e.target.value.slice(0, MAX_NOTE_LENGTH)
            setNote(v)
            autoResize()
          }}
        />
        <div className={`mt-1 text-right text-xs ${note.length >= MAX_NOTE_LENGTH ? 'text-destructive' : note.length >= MAX_NOTE_LENGTH * 0.9 ? 'text-warning' : 'text-muted-foreground'}`}>
          {note.length}/{MAX_NOTE_LENGTH}
        </div>
        <DialogFooter className="mt-4 flex-row gap-2">
          <Button variant="outline" className="flex-1 min-h-[44px]" onClick={() => onOpenChange(false)} disabled={loading}>
            {t('Cancel')}
          </Button>
          <Button variant="destructiveSolid" className="min-h-[44px] flex-1" onClick={submit} disabled={loading}>
            {loading ? <BusyIcon /> : null}
            {loading ? t('Submitting...') : t('Submit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
