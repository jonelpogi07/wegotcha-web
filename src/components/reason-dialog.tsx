import { useState } from 'react'
import { t } from '@/lib/t'
import { BusyButton } from '@/components/done'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

/** Asks why before something is stopped; the other side reads the reason. */
export function ReasonDialog({ open, title, description, confirmLabel, busy, onClose, onConfirm }: {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  busy: boolean
  onClose: () => void
  onConfirm: (reason: string) => void
}) {
  const [reason, setReason] = useState('')
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="stop-reason">{t('Reason')}</Label>
          <Textarea id="stop-reason" value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} className="min-h-20" />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{t('Keep')}</Button>
          <BusyButton variant="destructiveSolid" busy={busy} disabled={!reason.trim()} onClick={() => onConfirm(reason.trim())}>{confirmLabel}</BusyButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
