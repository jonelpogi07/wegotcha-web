import { t } from '@/lib/t'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { BrandLogo } from '@/components/brand-logo'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { LegalLinks } from '@/components/legal/legal-page'
import { AdultAndTerms } from '@/components/legal/adult-and-terms'
import { GoogleButton } from '@/components/google-button'
import { GoogleFinish } from '@/components/google-finish'
import { PasswordRules } from '@/components/password-rules'
import { tooEasy } from '@/lib/easy-password'
import { GOOGLE_CLIENT_ID } from '@/lib/google'
import { LEGAL_VERSION } from '@/lib/legal'
import { safeRedirect } from '@/lib/session'
import type { AuthResponse, GoogleLoginResponse } from '@/types'

type Mode = 'login' | 'register' | 'reset'

export function LoginPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { signIn } = useAuth()
  const redirect = safeRedirect(params.get('redirect'))

  const [mode, setMode] = useState<Mode>('login')
  useDocumentTitle(mode === 'login' ? t('Log In') : mode === 'reset' ? t('New Password') : t('Sign Up'))
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [codeSent, setCodeSent] = useState<{ mode: Mode; email: string } | null>(null)
  const [emailCode, setEmailCode] = useState('')
  const [submitting, setSubmitting] = useState<'form' | 'code' | 'google' | null>(null)
  const [acceptedLegal, setAcceptedLegal] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [google, setGoogle] = useState<{ idToken: string; start: GoogleLoginResponse } | null>(null)

  async function enter(res: AuthResponse) {
    await signIn(res)
    toast.success(t('Welcome, {0}!', res.user.firstName || res.user.fullName.split(' ')[0]), {
      description: t('You are signed in and ready to find or post gigs.'),
    })
    navigate(redirect, { replace: true })
  }

  async function finish(promise: Promise<AuthResponse>) {
    setError(null)
    try {
      await enter(await promise)
    } catch (e) {
      setError(e instanceof Error ? e.message : t('Something went wrong.'))
    } finally {
      setSubmitting(null)
    }
  }

  async function onGoogle(idToken: string) {
    setError(null)
    setSubmitting('google')
    try {
      const start = await api.auth.google({ idToken })
      if (start.auth) await enter(start.auth)
      else setGoogle({ idToken, start })
    } catch (e) {
      setError(e instanceof Error ? e.message : t('Something went wrong.'))
    } finally {
      setSubmitting(null)
    }
  }

  // Shown only for the form and email that asked for the code.
  const waitingForCode = codeSent !== null && codeSent.mode === mode && codeSent.email === email.trim()

  // Not the name on a reset: that would tell a stranger whose account it is.
  const personal = mode === 'register' ? [firstName, lastName, firstName + ' ' + lastName, email] : [email]

  async function sendCode() {
    setError(null)
    setSubmitting('code')
    try {
      if (mode === 'reset') await api.auth.forgotPassword({ email: email.trim() })
      else await api.auth.requestEmailCode(email.trim())
      setCodeSent({ mode, email: email.trim() })
      setEmailCode('')
    } catch (e) {
      setError(e instanceof Error ? e.message : t('Something went wrong.'))
    } finally {
      setSubmitting(null)
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (mode !== 'login') {
      if (mode === 'register' && !acceptedLegal) {
        setError(t('Please confirm that you are 18 or older and agree to the Terms and Privacy Policy.'))
        setSubmitting(null)
        return
      }
      if (tooEasy(password, personal)) {
        setError(t('This password is too easy to guess. Try a few words together.'))
        setSubmitting(null)
        return
      }
      if (password !== confirmPassword) {
        setError(t('Passwords do not match.'))
        setSubmitting(null)
        return
      }
      if (!waitingForCode) {
        void sendCode()
        return
      }
      if (!/^\d{6}$/.test(emailCode)) {
        setError(t('Enter the 6-digit code from your email.'))
        return
      }
    }
    setSubmitting('form')
    void finish(
      mode === 'login'
        ? api.auth.login({ email, password })
        : mode === 'reset'
        ? api.auth.resetPassword({ email: email.trim(), code: emailCode, password })
        : api.auth.register({
            email: email.trim(),
            password,
            firstName,
            lastName,
            adult: acceptedLegal,
            emailCode,
            acceptedTermsVersion: LEGAL_VERSION,
          }),
    )
  }

  return (
    <div className="flex flex-1 flex-col px-5 pt-4 pb-8 bg-background">
      <Link
        to="/explore"
        className="inline-flex w-fit items-center gap-1 rounded-md text-sm font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t('Browse as guest')}
      </Link>

      <div className="mt-8 flex flex-col gap-2">
        <BrandLogo />
        <h1 className="mt-4 text-balance text-3xl leading-tight font-extrabold">
          {google ? t('Almost done.') : mode === 'login' ? t('For everything you need, wegotcha!') : mode === 'reset' ? t('Set a new password.') : t('Gumawa ng account.')}
        </h1>
        <p className="text-sm text-muted-foreground">
          {google
            ? t('Check your details to finish.')
            : mode === 'login'
            ? t('Find gigs, helpers, stores, stays and partner services right in your barangay.')
            : mode === 'reset'
            ? t('Type your email and a new password. We email you a code to confirm it is you.')
            : t('Mag-post ng gig o mag-apply sa loob ng isang minuto.')}
        </p>
      </div>

      {google ? (
        <GoogleFinish idToken={google.idToken} start={google.start} onDone={enter} onBack={() => setGoogle(null)} />
      ) : (
        <>
      {GOOGLE_CLIENT_ID && mode !== 'reset' ? (
        <div className="mt-6 flex flex-col gap-4">
          <GoogleButton busy={submitting === 'google'} onToken={(idToken) => void onGoogle(idToken)} />
          <p className="flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
            {t('or use your email')}
          </p>
        </div>
      ) : null}

      <div role="tablist" aria-label={t('Account')} className="mt-6 grid grid-cols-2 rounded-xl bg-secondary p-1">
        {(['login', 'register'] as const).map((m) => (
          <button
            key={m}
            role="tab"
            type="button"
            aria-selected={mode === m}
            onClick={() => {
              if (mode === 'reset') {
                setPassword('')
                setConfirmPassword('')
              }
              setMode(m)
              setError(null)
            }}
            className={cn(
              'h-9 rounded-lg text-sm font-semibold text-muted-foreground transition-colors',
              mode === m && 'bg-card text-foreground shadow-sm',
            )}
          >
            {m === 'login' ? t('Log in') : t('Sign up')}
          </button>
        ))}
      </div>

      <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-4">
        {mode === 'register' ? (
          <>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="firstName">{t('First name')}</Label>
              <Input
                id="firstName"
                autoComplete="given-name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                minLength={1}
                className="h-11 rounded-xl! bg-card!"
                placeholder={t('e.g. Juan')}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="lastName">{t('Last name')}</Label>
              <Input
                id="lastName"
                autoComplete="family-name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                minLength={1}
                className="h-11 rounded-xl! bg-card!"
                placeholder={t('e.g. Dela Cruz')}
              />
            </div>
          </>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">{t('Email')}</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="h-11 rounded-xl! bg-card!"
            placeholder="you@email.com"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password">{mode === 'reset' ? t('New password') : t('Password')}</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={mode === 'login' ? 6 : 8}
              maxLength={mode === 'login' ? undefined : 100}
              className="h-11 rounded-xl! bg-card! pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground hover:text-foreground"
              aria-label={showPassword ? t('Hide password') : t('Show password')}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {mode !== 'login' ? <PasswordRules password={password} personal={personal} /> : null}
          {mode === 'login' && (
            <button
              type="button"
              onClick={() => {
                setMode('reset')
                setPassword('')
                setConfirmPassword('')
                setError(null)
              }}
              className="min-h-11 self-end text-sm font-semibold underline"
            >
              {t('Forgot password?')}
            </button>
          )}
        </div>

        {mode !== 'login' ? (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="confirmPassword">{t('Confirm password')}</Label>
            <div className="relative">
              <Input
                id="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={8}
                maxLength={100}
                className="h-11 rounded-xl! bg-card! pr-11"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((s) => !s)}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground hover:text-foreground"
                aria-label={showConfirmPassword ? t('Hide password') : t('Show password')}
              >
                {showConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {confirmPassword && password !== confirmPassword ? (
              <p className="text-xs text-destructive">{t('Passwords do not match.')}</p>
            ) : null}
          </div>
        ) : null}
        {mode === 'register' ? (
          <AdultAndTerms checked={acceptedLegal} onChange={setAcceptedLegal} />
        ) : null}
        {waitingForCode ? (
          <div className="flex flex-col gap-1.5 rounded-xl border bg-card p-3">
            <Label htmlFor="emailCode">{t('Email code')}</Label>
            <p role="status" className="text-sm break-words text-muted-foreground">
              {t('{0} Check your spam folder too. It works for 15 minutes.', mode === 'reset' ? t('If {0} has an account, we sent it a 6-digit code.', codeSent.email) : t('We sent a 6-digit code to {0}.', codeSent.email))}
            </p>
            <Input
              id="emailCode"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              value={emailCode}
              onChange={(e) => setEmailCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="h-11 text-center text-lg font-bold tracking-[0.3em]"
              placeholder="000000"
            />
            <button
              type="button"
              disabled={submitting !== null}
              onClick={() => void sendCode()}
              className="min-h-11 self-start text-sm font-semibold underline disabled:opacity-60"
            >
              {submitting === 'code' ? t('Sending...') : t('Send again')}
            </button>
          </div>
        ) : null}
        {error ? (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
            {error}
          </p>
        ) : null}

        <Button
          type="submit"
          className="h-12 text-base font-bold"
          disabled={submitting !== null || (mode === 'register' && !acceptedLegal)}
        >
          {submitting === 'form' ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          {mode === 'login' ? t('Log in') : waitingForCode ? (mode === 'reset' ? t('Save new password') : t('Create account')) : t('Send code to my email')}
        </Button>
      </form>
        </>
      )}

      <LegalLinks className="mt-6 self-center" />
    </div>
  )
}
