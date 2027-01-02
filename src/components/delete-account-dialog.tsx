import { t } from '@/lib/t'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { GoogleButton } from '@/components/google-button'
import { useAuth } from '@/lib/auth'
import { api } from '@/services/api'
import { done } from '@/lib/done'
import { BusyIcon } from '@/components/done'

/** Explains what is erased and kept, then deletes the account after a password check. */
export function DeleteAccountDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { user, signOut } = useAuth()
  const coins = user?.gigCoins ?? 0
  const [forfeit, setForfeit] = useState(false)
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [googleIdToken, setGoogleIdToken] = useState('')
  const byGoogle = user?.hasPassword === false
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function confirm() {
    setLoading(true)
    setError(null)
    try {
      await api.users.deleteAccount(byGoogle ? { googleIdToken } : { password }, forfeit)
      await done(t('Your account was deleted'), { gone: true })
      signOut()
      navigate('/login', { replace: true })
    } catch (e) {
      setGoogleIdToken('')
      setError(e instanceof Error ? e.message : t('Could not delete your account. Try again.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !loading && onOpenChange(next)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('Delete your account?')}</DialogTitle>
          <DialogDescription>
            {t('This cannot be undone. Your photo, bio, phone, email, home pin and devices are erased, with the photos on your gigs and reviews, and the account is disabled. The name shown on old gigs, orders and reports becomes "Deleted user". GigCoin and safety records stay.')}
          </DialogDescription>
        </DialogHeader>
        {byGoogle ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm">{googleIdToken ? t('Google confirmed it is you.') : t('Choose your Google account to confirm.')}</p>
            {googleIdToken ? null : <GoogleButton onToken={setGoogleIdToken} />}
          </div>
        ) : (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="delete-password">{t('Type your password to confirm')}</Label>
          <Input
            id="delete-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-11 bg-card"
          />
        </div>
        )}
        {coins > 0 ? (
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={forfeit}
              onChange={(e) => setForfeit(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-[var(--accent-primary)]"
            />
            <span>
              {t('I give up my {0} GigCoins. They will not be paid back.', coins)}
            </span>
          </label>
        ) : null}
        {error ? (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <Button type="button" variant="outline" className="h-11" onClick={() => onOpenChange(false)} disabled={loading}>
            {t('Cancel')}
          </Button>
          <Button
            type="button"
            variant="destructiveSolid"
            className="h-11 font-bold"
            onClick={confirm}
            disabled={loading || (byGoogle ? !googleIdToken : password.length === 0) || (coins > 0 && !forfeit)}
          >
            {loading ? <BusyIcon /> : null}
            {t('Delete account')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
