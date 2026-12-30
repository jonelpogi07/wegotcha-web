import { t } from '@/lib/t'
import { useState } from 'react'
import { Link } from 'react-router'
import { useSWRConfig } from 'swr'
import { Camera, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/layout/app-shell'
import { Button } from '@/components/ui/button'
import { DatePicker } from '@/components/ui/date-picker'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { LocationSelect } from '@/components/ui/location-select'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ME_KEY, useAuth } from '@/lib/auth'
import { useMyIdCheck } from '@/hooks/use-api'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { ID_TYPE_LABELS, idCheckError } from '@/lib/id-check'
import { assertImageSize, assertSourceImage, toUploadableImage } from '@/lib/image'
import { api } from '@/services/api'
import type { IdType } from '@/types'
import { BrandLoader } from '@/components/brand-loader'
import { celebrate } from '@/lib/done'
import { BusyIcon } from '@/components/done'

/** Profile → Verify your ID: send an ID and selfie once, then see the result. */
export function VerifyIdPage() {
  const { data, error, isLoading, mutate } = useMyIdCheck()
  const { user } = useAuth()
  useDocumentTitle(t('Verify your ID'))

  return (
    <>
      <PageHeader title={t('Verify your ID')} backTo="/profile" />
      <main className="flex-1 space-y-4 px-4 py-4">
        {isLoading ? <div role="status" className="flex justify-center py-12"><BrandLoader /><span className="sr-only">{t('Loading')}</span></div> : null}
        {error && !data ? (
          <div className="flex flex-col items-center gap-3 py-8">
            <p role="alert" className="text-sm text-destructive">{t('Could not load your ID check.')}</p>
            <Button onClick={() => void mutate()}>{t('Try again')}</Button>
          </div>
        ) : null}
        {data && data.status !== 'APPROVED' && user && !user.phoneVerified ? (
          <Link to="/verify-phone" className="block rounded-2xl border border-warning-border bg-warning-soft p-3 text-sm">
            <span className="block font-bold">{t('Verify your phone number too')}</span>
            <span className="block text-xs">{t('We can only approve your ID after your number is verified.')}</span>
          </Link>
        ) : null}
        {data?.status === 'APPROVED' ? <Status title={t('Your ID is verified')} body={t('You can take gigs and deliveries, and open a store, service or property.')} /> : null}
        {data?.status === 'PENDING' ? <Status title={t('Waiting for review')} body={t('Usually reviewed within 24 hours. You can still book and order while you wait.')} /> : null}
        {data?.status === 'REJECTED' ? <Status title={t('Please send your ID again')} body={data.reason ?? t('It was not approved.')} /> : null}
        {data?.status === 'NONE' ? <Status title={t('Verify your ID to start earning')} body={t('Needed once, for gigs, deliveries, stores, services and stays. You do not need this to book or order.')} /> : null}
        {user && (data?.status === 'NONE' || data?.status === 'REJECTED') ? <VerifyIdForm askPlace={!user.barangay} onSent={async () => { await mutate() }} /> : null}
      </main>
    </>
  )
}

function Status({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-4" role="status">
      <p className="text-sm font-bold">{title}</p>
      <p className="text-sm text-muted-foreground">{body}</p>
    </div>
  )
}

function VerifyIdForm({ askPlace, onSent }: { askPlace: boolean; onSent: () => Promise<void> }) {
  const { mutate: mutateAll } = useSWRConfig()
  const [place, setPlace] = useState('')
  const [idType, setIdType] = useState<IdType | ''>('')
  const [idNumber, setIdNumber] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [idPhoto, setIdPhoto] = useState<File | null>(null)
  const [selfie, setSelfie] = useState<File | null>(null)
  const [consent, setConsent] = useState(false)
  const [sending, setSending] = useState(false)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const today = new Date().toLocaleDateString('en-CA')
    const problem = idCheckError({ idType, idNumber, birthDate, hasIdPhoto: Boolean(idPhoto), hasSelfie: Boolean(selfie), consent }, today)
    if (problem || !idType || !idPhoto || !selfie) {
      toast.error(problem)
      return
    }
    if (askPlace && !place) {
      toast.error(t('Choose your barangay.'))
      return
    }
    setSending(true)
    try {
      if (askPlace) {
        const [barangay, city] = place.split('|')
        await api.users.updateMe({ barangay, city })
      }
      await api.idCheck.submit({ idType, idNumber: idNumber.trim(), birthDate, consent, idPhoto, selfie })
      await celebrate(t('Your ID was sent!'), { description: t('Usually reviewed within 24 hours. You can still book and order while you wait.') })
      if (askPlace) void mutateAll((key) => Array.isArray(key) && key[0] === ME_KEY)
      await onSent()
    } catch (cause) {
      toast.error(t('Could not send your ID'), { description: cause instanceof Error ? cause.message : t('Please try again.') })
    } finally {
      setSending(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="id-type">{t('ID type')}</Label>
        <Select value={idType || null} onValueChange={(type) => type && setIdType(type)}>
          <SelectTrigger id="id-type" className="data-[size=default]:h-11">
            <SelectValue>{idType ? ID_TYPE_LABELS[idType] : t('Choose your ID')}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(ID_TYPE_LABELS) as IdType[]).map((type) => <SelectItem key={type} value={type}>{ID_TYPE_LABELS[type]}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="id-number">{t('ID number')}</Label>
        <Input id="id-number" value={idNumber} onChange={(e) => setIdNumber(e.target.value)} maxLength={40} autoComplete="off" className="h-11" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="id-birth-date">{t('Birth date')}</Label>
        <DatePicker id="id-birth-date" max={new Date().toLocaleDateString('en-CA')} value={birthDate} placeholder={t('Choose your birth date')} onChange={setBirthDate} className="h-11" />
      </div>
      {askPlace ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="id-place">{t('Barangay / City')}</Label>
          <LocationSelect id="id-place" value={place} onValueChange={setPlace} required />
        </div>
      ) : null}
      <PhotoField id="id-photo" label={t('Photo of your ID')} hint={t('The whole card, with every word easy to read.')} capture="environment" file={idPhoto} onChange={setIdPhoto} />
      <PhotoField id="id-selfie" label={t('Selfie holding your ID')} hint={t('Take it now. Your face and the ID must both be clear. No filters or edits.')} capture="user" file={selfie} onChange={setSelfie} />
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-5 shrink-0" />
        <span>
          {t('I agree that an admin checks my ID and selfie. The photos are deleted after the check. See the')}{' '}
          <Link to="/privacy" className="font-semibold underline">{t('Privacy Policy')}</Link>.
        </span>
      </label>
      <Button type="submit" className="h-11 w-full font-bold" disabled={sending}>
        {sending ? <BusyIcon /> : null}
        {sending ? t('Sending…') : t('Send for review')}
      </Button>
    </form>
  )
}

function PhotoField({ id, label, hint, capture, file, onChange }: {
  id: string
  label: string
  hint: string
  capture: 'user' | 'environment'
  file: File | null
  onChange: (file: File) => void
}) {
  const [busy, setBusy] = useState(false)

  async function pick(picked: File | undefined) {
    if (!picked) return
    setBusy(true)
    try {
      assertSourceImage(picked)
      const ready = await toUploadableImage(picked)
      assertImageSize(ready)
      onChange(ready)
    } catch (cause) {
      toast.error(t('Could not use that photo'), { description: cause instanceof Error ? cause.message : t('Please try another one.') })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <p className="text-xs text-muted-foreground">{hint}</p>
      {/* capture opens the camera on phones; a computer still shows its file picker. */}
      <label htmlFor={id} className="flex h-11 w-fit cursor-pointer items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold focus-within:ring-2 focus-within:ring-ring">
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Camera className="size-4" aria-hidden="true" />}
        {file ? t('Photo added. Take again') : t('Take photo')}
        <span className="sr-only">: {label}</span>
        <input id={id} type="file" accept="image/*" capture={capture} className="sr-only" onChange={(e) => void pick(e.target.files?.[0])} />
      </label>
    </div>
  )
}
