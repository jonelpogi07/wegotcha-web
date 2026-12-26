import { t } from '@/lib/t'
import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/lib/auth'
import { api } from '@/services/api'

/** Changing the password signs out every other device; this one keeps going on the new token. */
export function ChangePasswordDialog({ onClose }: { onClose: () => void }) {
  const { signIn } = useAuth()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save(event: React.FormEvent) {
    event.preventDefault()
    if (next !== again) return setError(t('The new passwords do not match.'))
    setSaving(true)
    setError(null)
    try {
      await signIn(await api.users.changePassword(current, next))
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
            <DialogTitle>{t('Change password')}</DialogTitle>
            <DialogDescription>{t('Your other devices will be logged out.')}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="current-password">{t('Current password')}</Label>
            <Input id="current-password" type="password" autoComplete="current-password" required maxLength={100} value={current} onChange={(e) => setCurrent(e.target.value)} className="h-11" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="new-password">{t('New password (at least 8 characters)')}</Label>
            <Input id="new-password" type="password" autoComplete="new-password" required minLength={8} maxLength={100} value={next} onChange={(e) => setNext(e.target.value)} className="h-11" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="new-password-again">{t('New password again')}</Label>
            <Input id="new-password-again" type="password" autoComplete="new-password" required maxLength={100} value={again} onChange={(e) => setAgain(e.target.value)} className="h-11" />
          </div>
          {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>{t('Cancel')}</Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {t('Change password')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
