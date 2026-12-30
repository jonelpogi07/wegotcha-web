import { t } from '@/lib/t'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Camera, CheckCircle2, ChevronRight, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useSWRConfig } from 'swr'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ME_KEY, useAuth } from '@/lib/auth'
import { gcashError } from '@/lib/stay-downpayment'
import { uploadRiderDocument } from '@/lib/upload'
import { api } from '@/services/api'
import { tokenStorage } from '@/services/token'
import type { UserDTO } from '@/types'
import { done } from '@/lib/done'
import { BusyIcon } from '@/components/done'

export const hasGcash = (user: UserDTO | null | undefined) => Boolean(user?.gcashAccountName && user.gcashNumber && user.gcashQrUrl)

/** Is the person ready to be paid? Shown on every form that needs their GCash; the account itself lives in Profile. */
export function GcashStatus({ need }: { need: string }) {
  const { user } = useAuth()
  const ready = hasGcash(user)
  const { mutate } = useSWRConfig()
  // The account is added in another tab; look again when the person comes back.
  useEffect(() => {
    if (ready) return
    const look = () => void mutate([ME_KEY, tokenStorage.get()])
    window.addEventListener('focus', look)
    return () => window.removeEventListener('focus', look)
  }, [ready, mutate])
  return (
    <Link
      to="/profile/gcash"
      target="_blank" // the form around it is not saved yet
      className={`flex min-h-12 items-center gap-3 rounded-xl border p-3 ${ready ? 'border-border bg-card' : 'border-warning-border bg-warning-soft text-warning-ink'}`}
    >
      {ready ? <CheckCircle2 className="size-5 shrink-0 text-success-ink" aria-hidden="true" /> : null}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold">{ready ? t('GCash account') : t('Add your GCash account')}</span>
        <span className={`block text-xs ${ready ? 'truncate text-muted-foreground' : ''}`}>
          {ready ? `${user?.gcashAccountName} · ${user?.gcashNumber}` : need}
        </span>
      </span>
      <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
    </Link>
  )
}

/** The one GCash account used for the store, rider application, stays, services and gigs. */
export function GcashAccountForm({ user }: { user: UserDTO }) {
  const { mutate } = useSWRConfig()
  const fileRef = useRef<HTMLInputElement>(null)
  const [accountName, setAccountName] = useState(user.gcashAccountName ?? '')
  const [number, setNumber] = useState(user.gcashNumber ?? '')
  const [qrUrl, setQrUrl] = useState(user.gcashQrUrl ?? '')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)

  async function uploadQr(file: File | undefined) {
    if (!file) return
    setUploading(true)
    try {
      setQrUrl(await uploadRiderDocument(file))
    } catch (cause) {
      toast.error(t('Could not upload the image'), { description: cause instanceof Error ? cause.message : t('Please try again.') })
    } finally {
      setUploading(false)
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const problem = gcashError({ accountName, number, qrUrl })
    if (problem) {
      toast.error(problem)
      return
    }
    setSaving(true)
    try {
      const saved = await api.users.updateGcash({ accountName: accountName.trim(), number, qrUrl })
      setNumber(saved.gcashNumber ?? number)
      await Promise.all([mutate([ME_KEY, tokenStorage.get()]), mutate('/merchants/me')])
      await done(t('GCash account saved'))
    } catch (cause) {
      toast.error(t('Could not save your GCash account'), { description: cause instanceof Error ? cause.message : t('Please try again.') })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4">
      <p className="text-sm text-muted-foreground">
        {t('People pay you here for your store, stays, services and gigs. Riders need one to apply. Only someone who needs to pay you can see it. Use an account in the same name as your ID.')}
      </p>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="gcash-name">{t('Account name')}</Label>
        <Input id="gcash-name" className="h-11" value={accountName} onChange={(event) => setAccountName(event.target.value)} maxLength={100} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="gcash-number">{t('GCash number')}</Label>
        <Input id="gcash-number" className="h-11" inputMode="tel" value={number} onChange={(event) => setNumber(event.target.value)} maxLength={20} placeholder={t('09XX XXX XXXX')} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>{t('GCash QR code')}</Label>
        {qrUrl ? <img src={qrUrl} alt={t('Your GCash QR code')} className="size-40 rounded-xl border border-border object-contain" /> : null}
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(event) => { void uploadQr(event.target.files?.[0]); event.target.value = '' }} />
        <Button type="button" variant="outline" className="h-11 w-fit" disabled={uploading} onClick={() => fileRef.current?.click()}>
          {uploading ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Camera aria-hidden="true" />}
          {qrUrl ? t('Change QR code') : t('Upload QR code')}
        </Button>
      </div>
      <Button type="submit" className="h-11 w-full font-bold" disabled={saving || uploading}>
        {saving ? <BusyIcon /> : null}
        {t('Save')}
      </Button>
    </form>
  )
}
