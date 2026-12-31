import { t } from '@/lib/t'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import qrcode from 'qrcode-generator'
import { toast } from 'sonner'
import { BrandLoader } from '@/components/brand-loader'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useArrivalCode, useRefreshAll } from '@/hooks/use-api'
import { ENTERED_COPY, ENTER_COPY, SHOW_COPY, qrText, type ArrivalKind } from '@/lib/arrival-code'
import { api } from '@/services/api'
import { ApiError } from '@/services/token'
import { done } from '@/lib/done'
import { BusyIcon } from '@/components/done'

interface Meeting {
  kind: ArrivalKind
  id: number
}
interface DialogProps extends Meeting {
  open: boolean
  onClose: () => void
  /** What to show when the code was right, in place of the short message. */
  onAccepted?: () => Promise<void>
}

/** The QR and PIN, for the person being met. */
export function ShowCodeDialog({ kind, id, open, onClose }: DialogProps) {
  const { data, error, mutate } = useArrivalCode(kind, id, open)
  const refreshAll = useRefreshAll()
  const used = open && error instanceof ApiError && error.status === 409
  const image = useMemo(() => {
    if (!data) return ''
    const qr = qrcode(0, 'M')
    qr.addData(qrText(kind, id, data.pin))
    qr.make()
    return qr.createDataURL(8, 32)
  }, [data, kind, id])

  useEffect(() => {
    if (!used) return
    onClose()
    void refreshAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [used])

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose() }}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{SHOW_COPY[kind].button.replace('Show ', 'Your ')}</DialogTitle>
          <DialogDescription className="font-semibold">{SHOW_COPY[kind].note}</DialogDescription>
        </DialogHeader>
        {data ? (
          <div className="flex flex-col items-center gap-2">
            <img src={image} alt="QR code" className="w-56 rounded-xl bg-white" />
            <p className="text-4xl font-extrabold tracking-[0.3em]" aria-label={t('PIN {0}', data.pin.split('').join(' '))}>{data.pin}</p>
            <p className="text-sm text-muted-foreground">{t('They scan the QR or type the PIN.')}</p>
          </div>
        ) : error ? (
          <div className="flex flex-col gap-2">
            <p role="alert" className="text-sm text-destructive">{error instanceof Error ? error.message : t('Could not load the code.')}</p>
            <Button onClick={() => void mutate()}>{t('Try again')}</Button>
          </div>
        ) : <BrandLoader className="mx-auto" label={t('Loading')} />}
      </DialogContent>
    </Dialog>
  )
}

/** Type the other person's PIN, for the person arriving. Scanning is in the app. */
export function EnterCodeDialog({ kind, id, open, onClose, onAccepted }: DialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose() }}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{ENTER_COPY[kind].button}</DialogTitle>
          <DialogDescription>{ENTER_COPY[kind].note}</DialogDescription>
        </DialogHeader>
        <EnterCode kind={kind} id={id} onClose={onClose} onAccepted={onAccepted} />
      </DialogContent>
    </Dialog>
  )
}

function EnterCode({ kind, id, onClose, onAccepted }: Meeting & Pick<DialogProps, 'onClose' | 'onAccepted'>) {
  const refreshAll = useRefreshAll()
  const [pin, setPin] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const lock = useRef(false) // flips at once so a double tap cannot send twice

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (lock.current || pin.length !== 4) return
    lock.current = true
    setPending(true)
    setError(null)
    try {
      await api.arrivalCodes.enter(kind, id, pin)
      await (onAccepted ? onAccepted() : done(ENTERED_COPY[kind].title, { description: ENTERED_COPY[kind].note }))
      onClose()
      await refreshAll().catch(() => {})
    } catch (e) {
      setError(e instanceof Error ? e.message : t('Please try again.'))
    } finally {
      lock.current = false
      setPending(false)
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-3">
      <Label htmlFor="arrival-pin">{t('4-digit PIN')}</Label>
      <Input id="arrival-pin" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" autoComplete="off" autoFocus className="h-14 text-center text-2xl font-bold tracking-[0.3em]" />
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <Button type="submit" className="h-11 font-bold" disabled={pending || pin.length !== 4}>{pending ? <BusyIcon /> : null}{pending ? t('Checking...') : t('Confirm')}</Button>
    </form>
  )
}

/** Main button for one meeting: opens the code, or the place to enter it. */
export function CodeButton({ side, kind, id, label, disabled, quiet, onAccepted }: Meeting & { side: 'show' | 'enter'; label?: string; disabled?: boolean; /** Another button on the page is the main one. */ quiet?: boolean; onAccepted?: () => Promise<void> }) {
  const [open, setOpen] = useState(false)
  const CodeDialog = side === 'show' ? ShowCodeDialog : EnterCodeDialog
  return (
    <>
      <Button variant={quiet ? 'outline' : 'default'} className="h-auto min-h-11 w-full py-2 whitespace-normal font-bold" disabled={disabled} onClick={() => setOpen(true)}>
        {label ?? (side === 'show' ? SHOW_COPY : ENTER_COPY)[kind].button}
      </Button>
      <CodeDialog kind={kind} id={id} open={open} onClose={() => setOpen(false)} onAccepted={onAccepted} />
    </>
  )
}

/** Quiet button that tells admin the other side is not there. */
export function NotThereButton({ label, who, onReport }: { label: string; who: string; onReport: () => Promise<unknown> }) {
  const refreshAll = useRefreshAll()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  async function report() {
    setSaving(true)
    try {
      await onReport()
      await done(t('Admin was told'))
      setOpen(false)
      await refreshAll()
    } catch (e) {
      toast.error(t('Could not send the report'), { description: e instanceof Error ? e.message : t('Please try again.') })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Button variant="destructive" className="h-11 w-full font-semibold" onClick={() => setOpen(true)}>{label}</Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`${label}?`}
        description={t('Admin will be told and will check. Try messaging the {0} first.', who)}
        cancelLabel={t('Go back')}
        confirmLabel={t('Tell admin')}
        intent="destructive"
        loading={saving}
        onConfirm={report}
      />
    </>
  )
}
