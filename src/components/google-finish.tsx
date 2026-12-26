import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { AdultAndTerms } from '@/components/legal/adult-and-terms'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { LEGAL_VERSION } from '@/lib/legal'
import { t } from '@/lib/t'
import { api } from '@/services/api'
import type { AuthResponse, GoogleLoginResponse } from '@/types'

/** What Google cannot tell us: age and consent for a new person, and an emailed code for some work addresses. */
export function GoogleFinish({ idToken, start, onDone, onBack }: {
  idToken: string
  start: GoogleLoginResponse
  onDone: (auth: AuthResponse) => Promise<void>
  onBack: () => void
}) {
  const isNew = start.status === 'NEW'
  const [firstName, setFirstName] = useState(start.firstName)
  const [lastName, setLastName] = useState(start.lastName)
  const [accepted, setAccepted] = useState(false)
  const [needsCode, setNeedsCode] = useState(start.status === 'CODE_NEEDED')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function send(emailCode?: string) {
    setBusy(true)
    setError(null)
    try {
      const answer = await api.auth.google({
        idToken,
        ...(isNew ? { firstName: firstName.trim(), lastName: lastName.trim(), adult: accepted, acceptedTermsVersion: LEGAL_VERSION } : {}),
        ...(emailCode ? { emailCode } : {}),
      })
      if (answer.auth) await onDone(answer.auth)
      else setNeedsCode(answer.status === 'CODE_NEEDED')
    } catch (e) {
      setError(e instanceof Error ? e.message : t('Something went wrong.'))
    } finally {
      setBusy(false)
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (needsCode && !/^\d{6}$/.test(code)) return setError(t('Enter the 6-digit code from your email.'))
    void send(needsCode ? code : undefined)
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
      <p className="text-sm break-words text-muted-foreground">{t('Google account: {0}', start.email)}</p>
      {isNew ? (
        <>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="google-first">{t('First name')}</Label>
            <Input id="google-first" autoComplete="given-name" required maxLength={50} value={firstName} onChange={(e) => setFirstName(e.target.value)} className="h-11 bg-card" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="google-last">{t('Last name')}</Label>
            <Input id="google-last" autoComplete="family-name" required maxLength={50} value={lastName} onChange={(e) => setLastName(e.target.value)} className="h-11 bg-card" />
          </div>
          <AdultAndTerms checked={accepted} onChange={setAccepted} />
        </>
      ) : null}
      {needsCode ? (
        <div className="flex flex-col gap-1.5 rounded-xl border bg-card p-3">
          <Label htmlFor="google-code">{t('Email code')}</Label>
          <p role="status" className="text-sm break-words text-muted-foreground">
            {t('{0} Check your spam folder too. It works for 15 minutes.', t('We sent a 6-digit code to {0}.', start.email))}
          </p>
          <Input
            id="google-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="h-11 text-center text-lg font-bold tracking-[0.3em]"
            placeholder="000000"
          />
          <button type="button" disabled={busy} onClick={() => void send()} className="min-h-11 self-start text-sm font-semibold underline disabled:opacity-60">
            {t('Send again')}
          </button>
        </div>
      ) : null}
      {error ? <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">{error}</p> : null}
      <Button type="submit" className="h-12 text-base font-bold" disabled={busy || (isNew && !accepted)}>
        {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        {isNew ? t('Create account') : t('Log in')}
      </Button>
      <button type="button" disabled={busy} onClick={onBack} className="min-h-11 text-sm font-semibold underline">{t('Go back')}</button>
    </form>
  )
}
