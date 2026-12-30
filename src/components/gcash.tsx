import { t } from '@/lib/t'
import { useRef, useState, type ReactNode } from 'react'
import { Check, Copy, Loader2, Paperclip } from 'lucide-react'
import { toast } from 'sonner'
import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { uploadOrderProof } from '@/lib/upload'
import { BusyIcon } from '@/components/done'

export interface GcashAccount {
  name?: string | null
  number?: string | null
  qrUrl?: string | null
}

/** Whom to pay: name, QR and a number to copy. */
export function GcashDetails({ account, fallbackName, label }: { account: GcashAccount; fallbackName: string; label: string }) {
  const [copied, setCopied] = useState(false)

  async function copyNumber() {
    if (!account.number) return
    try {
      await navigator.clipboard.writeText(account.number)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      toast.error(t('Could not copy the number'))
    }
  }

  return (
    <section className="flex flex-col gap-2 rounded-2xl border border-border p-3" aria-label={label}>
      <p className="text-sm font-bold">{account.name ?? fallbackName}</p>
      {account.qrUrl ? <img src={account.qrUrl} alt={`${label} QR code`} className="mx-auto size-48 rounded-xl object-contain" /> : null}
      {account.number ? (
        <div className="flex items-center justify-center gap-2">
          <span className="text-sm tabular-nums">{account.number}</span>
          <button
            type="button"
            onClick={() => void copyNumber()}
            aria-label={t('Copy GCash number')}
            className="flex size-11 items-center justify-center rounded border border-input hover:bg-secondary"
          >
            {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
          </button>
        </div>
      ) : null}
    </section>
  )
}

/** Pay someone's GCash directly, then send the reference number and a screenshot. */
export function GcashPaySheet({
  title,
  account,
  payee,
  noAccountText,
  initialReference,
  initialProof,
  submitLabel,
  onSubmit,
  onClose,
  children,
}: {
  title: string
  account: GcashAccount
  payee: { name: string; label: string }
  noAccountText: string
  initialReference: string | null
  initialProof: string | null
  submitLabel: string
  /** Throws to keep the sheet open with the reason. */
  onSubmit: (payment: { referenceNumber: string; proofUrl: string }) => Promise<void>
  onClose: () => void
  /** What is being paid and until when. */
  children: ReactNode
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [reference, setReference] = useState(initialReference ?? '')
  const [proofUrl, setProofUrl] = useState<string | null>(initialProof)
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  async function pickProof(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      setProofUrl(await uploadOrderProof(file))
      toast.success(t('Proof uploaded'))
    } catch (cause) {
      toast.error(t('Could not upload proof'), { description: cause instanceof Error ? cause.message : t('Please try again.') })
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  async function submit() {
    const ref = reference.trim()
    if (!ref) {
      toast.error(t('Enter your GCash reference number'))
      return
    }
    if (!proofUrl) {
      toast.error(t('Attach a screenshot of your payment'))
      return
    }
    setSubmitting(true)
    try {
      await onSubmit({ referenceNumber: ref, proofUrl })
      onClose()
    } catch (cause) {
      toast.error(t('Could not send your payment'), { description: cause instanceof Error ? cause.message : t('Please try again.') })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <BottomSheetModal isOpen onClose={onClose} title={title}>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4">
        {children}

        {account.number || account.qrUrl ? (
          <GcashDetails account={account} fallbackName={payee.name} label={payee.label} />
        ) : (
          <p role="status" className="rounded-xl border border-warning-border bg-warning-soft px-3 py-2 text-sm font-medium text-warning-ink">
            {noAccountText}
          </p>
        )}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="gcash-pay-ref">{t('GCash reference number')}</Label>
          <Input
            id="gcash-pay-ref"
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            placeholder={t('From your GCash receipt')}
            maxLength={100}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>{t('Payment proof')}</Label>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="flex min-h-11 w-fit items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-secondary disabled:opacity-50"
          >
            {uploading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Paperclip className="size-4" aria-hidden="true" />}
            {proofUrl ? t('Proof attached · change') : t('Attach screenshot')}
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(event) => void pickProof(event)} />
        </div>
      </div>

      <div className="shrink-0 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Button className="h-12 w-full font-bold" disabled={submitting || uploading} onClick={() => void submit()}>
          {submitting ? <BusyIcon /> : null}
          {submitLabel}
        </Button>
      </div>
    </BottomSheetModal>
  )
}
