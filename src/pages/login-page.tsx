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
import { LEGAL_VERSION } from '@/lib/legal'

type Mode = 'login' | 'register' | 'reset'

export function LoginPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { signIn } = useAuth()
  const redirect = params.get('redirect') || '/explore'

  const [mode, setMode] = useState<Mode>('login')
  useDocumentTitle(mode === 'login' ? 'Log In' : mode === 'reset' ? 'New Password' : 'Sign Up')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [codeSentTo, setCodeSentTo] = useState<string | null>(null)
  const [emailCode, setEmailCode] = useState('')
  const [submitting, setSubmitting] = useState<'form' | 'code' | null>(null)
  const [acceptedLegal, setAcceptedLegal] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function finish(promise: Promise<Awaited<ReturnType<typeof api.auth.login>>>) {
    setError(null)
    try {
      const res = await promise
      await signIn(res)
      toast.success(`Welcome, ${res.user.firstName || res.user.fullName.split(' ')[0]}!`, {
        description: 'You are signed in and ready to find or post gigs.',
      })
      navigate(redirect, { replace: true })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      setSubmitting(null)
    }
  }

  // The code belongs to one email, so changing the email asks for a new one.
  const waitingForCode = mode !== 'login' && codeSentTo !== null && codeSentTo === email.trim()

  async function sendCode() {
    setError(null)
    setSubmitting('code')
    try {
      if (mode === 'reset') await api.auth.forgotPassword({ email: email.trim() })
      else await api.auth.requestEmailCode(email.trim())
      setCodeSentTo(email.trim())
      setEmailCode('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      setSubmitting(null)
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (mode !== 'login') {
      if (mode === 'register' && !acceptedLegal) {
        setError('Please confirm that you are 18 or older and agree to the Terms and Privacy Policy.')
        setSubmitting(null)
        return
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.')
        setSubmitting(null)
        return
      }
      if (!waitingForCode) {
        void sendCode()
        return
      }
      if (!/^\d{6}$/.test(emailCode)) {
        setError('Enter the 6-digit code from your email.')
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
        Browse as guest
      </Link>

      <div className="mt-8 flex flex-col gap-2">
        <BrandLogo />
        <h1 className="mt-4 text-balance text-3xl leading-tight font-extrabold">
          {mode === 'login' ? 'Raket sa kanto, kita agad.' : mode === 'reset' ? 'Set a new password.' : 'Gumawa ng account.'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {mode === 'login'
            ? 'Find side-hustles and helpers right in your barangay.'
            : mode === 'reset'
            ? 'Type your email and a new password. We email you a code to confirm it is you.'
            : 'Mag-post ng gig o mag-apply sa loob ng isang minuto.'}
        </p>
      </div>

      <div role="tablist" aria-label="Account" className="mt-6 grid grid-cols-2 rounded-xl bg-secondary p-1">
        {(['login', 'register'] as const).map((m) => (
          <button
            key={m}
            role="tab"
            type="button"
            aria-selected={mode === m}
            onClick={() => {
              setMode(m)
              setError(null)
            }}
            className={cn(
              'h-9 rounded-lg text-sm font-semibold text-muted-foreground transition-colors',
              mode === m && 'bg-card text-foreground shadow-sm',
            )}
          >
            {m === 'login' ? 'Log in' : 'Sign up'}
          </button>
        ))}
      </div>

      <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-4">
        {mode === 'register' ? (
          <>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="firstName">First name</Label>
              <Input
                id="firstName"
                autoComplete="given-name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                minLength={1}
                className="h-11 bg-card"
                placeholder="e.g. Juan"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="lastName">Last name</Label>
              <Input
                id="lastName"
                autoComplete="family-name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                minLength={1}
                className="h-11 bg-card"
                placeholder="e.g. Dela Cruz"
              />
            </div>
          </>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="h-11 bg-card"
            placeholder="you@email.com"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password">{mode === 'reset' ? 'New password' : 'Password'}</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={mode === 'login' ? 6 : 8}
              className="h-11 bg-card pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground hover:text-foreground"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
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
              Forgot password?
            </button>
          )}
        </div>

        {mode !== 'login' ? (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="confirmPassword">Confirm password</Label>
            <div className="relative">
              <Input
                id="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={6}
                className="h-11 bg-card pr-11"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((s) => !s)}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground hover:text-foreground"
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              >
                {showConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {confirmPassword && password !== confirmPassword ? (
              <p className="text-xs text-destructive">Passwords do not match.</p>
            ) : null}
          </div>
        ) : null}
        {mode === 'register' ? (
          <label className="flex items-start gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={acceptedLegal}
              onChange={(e) => setAcceptedLegal(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-[var(--accent-primary)]"
              required
            />
            <span>
              I am 18 or older and I agree to the{' '}
              <Link to="/terms" className="font-semibold text-foreground underline">Terms</Link> and{' '}
              <Link to="/privacy" className="font-semibold text-foreground underline">Privacy Policy</Link>, and I
              have read the{' '}
              <Link to="/guidelines" className="font-semibold text-foreground underline">Guidelines</Link>.
            </span>
          </label>
        ) : null}
        {waitingForCode ? (
          <div className="flex flex-col gap-1.5 rounded-xl border bg-card p-3">
            <Label htmlFor="emailCode">Email code</Label>
            <p role="status" className="text-sm break-words text-muted-foreground">
              {mode === 'reset' ? `If ${codeSentTo} has an account, we sent it a 6-digit code.` : `We sent a 6-digit code to ${codeSentTo}.`} Check your spam folder too. It works for 15 minutes.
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
              {submitting === 'code' ? 'Sending...' : 'Send again'}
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
          {submitting !== null ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          {mode === 'login' ? 'Log in' : waitingForCode ? (mode === 'reset' ? 'Save new password' : 'Create account') : 'Send code to my email'}
        </Button>
      </form>

      <LegalLinks className="mt-6 self-center" />
    </div>
  )
}
