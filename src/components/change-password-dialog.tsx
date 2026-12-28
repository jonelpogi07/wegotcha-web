import { t } from '@/lib/t'
import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { PasswordRules } from '@/components/password-rules'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/lib/auth'
import { tooEasy } from '@/lib/easy-password'
import { api } from '@/services/api'

/** Someone who joined with Google has no password yet, so an emailed code takes its place.
 * Changing the password signs out every other device; this one keeps going on the new token. */
export function ChangePasswordDialog({ onClose }: { onClose: () => void }) {
  const { signIn, user } = useAuth()
  const [first] = useState(user?.hasPassword === false)
  const [codeSent, setCodeSent] = useState(false)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const personal = [user?.firstName, user?.lastName, `${user?.firstName ?? ''} ${user?.lastName ?? ''}`, user?.email]

  async function save(event: React.FormEvent) {
    event.preventDefault()
    if (tooEasy(next, personal)) return setError(t('This password is too easy to guess. Try a few words together.'))
    if (next !== again) return setError(t('The new passwords do not match.'))
    setSaving(true)
    setError(null)
    try {
      const email = user?.email ?? ''
      if (first && !codeSent) {
        await api.auth.forgotPassword({ email })
        setCodeSent(true)
        return
      }
      await signIn(first ? await api.auth.resetPassword({ email, code: current, password: next }) : await api.users.changePassword(current, next))
      toast.success(t('Password changed'))
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : t('Could not change your password. Please try again.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <form onSubmit={save} className="flex flex-col gap-3">
          <DialogHeader>
            <DialogTitle>{first ? t('Set a password') : t('Change password')}</DialogTitle>
            <DialogDescription>{first ? t('You can then log in with Google or with your email and password.') : t('Your other devices will be logged out.')}</DialogDescription>
          </DialogHeader>
          {first ? null : (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="current-password">{t('Current password')}</Label>
              <Input id="current-password" type="password" autoComplete="current-password" required maxLength={100} value={current} onChange={(e) => setCurrent(e.target.value)} className="h-11" />
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="new-password">{t('New password (at least 8 characters)')}</Label>
            <Input id="new-password" type="password" autoComplete="new-password" required minLength={8} maxLength={100} value={next} onChange={(e) => setNext(e.target.value)} className="h-11" />
            <PasswordRules password={next} personal={personal} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="new-password-again">{t('New password again')}</Label>
            <Input id="new-password-again" type="password" autoComplete="new-password" required maxLength={100} value={again} onChange={(e) => setAgain(e.target.value)} className="h-11" />
          </div>
          {codeSent ? (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password-code">{t('Email code')}</Label>
              <p role="status" className="text-sm break-words text-muted-foreground">{t('{0} Check your spam folder too. It works for 15 minutes.', t('We sent a 6-digit code to {0}.', user?.email))}</p>
              <Input id="password-code" inputMode="numeric" autoComplete="one-time-code" autoFocus required maxLength={6} value={current} onChange={(e) => setCurrent(e.target.value.replace(/\D/g, ''))} className="h-11" />
            </div>
          ) : null}
          {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>{t('Cancel')}</Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {!first ? t('Change password') : codeSent ? t('Save new password') : t('Send code to my email')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
