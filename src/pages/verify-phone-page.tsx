import { t } from '@/lib/t'
import { useState } from 'react'
import { toast } from 'sonner'
import { useSWRConfig } from 'swr'
import { PageHeader } from '@/components/layout/app-shell'
import { PhoneForm } from '@/components/phone-gate'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { usePhoneCheck } from '@/hooks/use-api'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { api } from '@/services/api'
import type { PhoneCheckDTO } from '@/types'
import { BrandLoader } from '@/components/brand-loader'
import { done } from '@/lib/done'
import { BusyButton } from '@/components/done'

/** Profile → Verify my number: ask for a code, wait for the text, type it. */
export function VerifyPhonePage() {
  const { data, error, isLoading, mutate } = usePhoneCheck()
  const { mutate: mutateAll } = useSWRConfig()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)
  useDocumentTitle(t('Verify your number'))

  const showNumberForm = data && data.status !== 'VERIFIED' && (editing || !data.phone)

  async function run(action: () => Promise<PhoneCheckDTO>) {
    setBusy(true)
    try {
      const next = await action()
      if (next.status === 'VERIFIED') await done(t('Mobile number verified'))
      await mutate(next, { revalidate: false })
      setCode('')
      if (next.status === 'VERIFIED') void mutateAll((key) => Array.isArray(key) && key[0] === '/users/me')
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t('Please try again.'))
      await mutate()
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title={t('Verify your number')} backTo="/profile" />
      <main className="flex-1 space-y-4 px-4 py-4">
        {isLoading ? <div role="status" className="flex justify-center py-12"><BrandLoader /><span className="sr-only">{t('Loading')}</span></div> : null}
        {error && !data ? <Button onClick={() => void mutate()}>{t('Could not load. Try again')}</Button> : null}
        {showNumberForm ? (
          <PhoneForm
            initial={data.phone ?? ''}
            onSaved={(check) => {
              setEditing(false)
              setCode('')
              void mutate(check, { revalidate: false })
            }}
          />
        ) : null}
        {data && !showNumberForm ? (
          <div role="status" className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-4">
            <p className="text-sm font-bold">
              {{ NONE: t('We will text you a 6-digit code'), REQUESTED: t('Your code is on its way'), SENT: t('Check your text messages'), VERIFIED: t('Your number is verified') }[data.status]}
            </p>
            <p className="text-sm text-muted-foreground">
              {{
                NONE: t('It goes to {0}. A person sends it, so it can take a few hours.', data.phone),
                REQUESTED: t('We will text {0} and alert you here. You can keep using wegotcha.', data.phone),
                SENT: t('We sent a code to {0}. It works for 24 hours.', data.phone),
                VERIFIED: t('Other people now see the verified badge on your profile.'),
              }[data.status]}
            </p>
          </div>
        ) : null}
        {data?.status === 'NONE' && !showNumberForm ? (
          <BusyButton className="h-11 w-full font-bold" busy={busy} onClick={() => void run(() => api.phoneCheck.request())}>{t('Send me a code')}</BusyButton>
        ) : null}
        {data?.status === 'SENT' && !showNumberForm ? (
          <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); void run(() => api.phoneCheck.confirm(code)) }}>
            <Label htmlFor="phone-code">{t('6-digit code')}</Label>
            <Input id="phone-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" className="h-12 text-center text-xl tracking-widest" />
            <p className="text-xs text-muted-foreground">{t('Never share this code. wegotcha will not call to ask for it.')}</p>
            <BusyButton type="submit" className="h-11 w-full font-bold" busy={busy} disabled={code.length !== 6}>{t('Verify')}</BusyButton>
            <BusyButton type="button" variant="ghost" busy={busy} onClick={() => void run(() => api.phoneCheck.request())}>{t('I did not get it. Send a new code')}</BusyButton>
          </form>
        ) : null}
        {data && data.status !== 'VERIFIED' && data.phone ? (
          <Button variant="ghost" className="h-11 w-full" disabled={busy} onClick={() => setEditing(!editing)}>
            {editing ? t('Keep my number') : t('Wrong number? Change it')}
          </Button>
        ) : null}
      </main>
    </>
  )
}
