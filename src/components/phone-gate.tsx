import { t } from '@/lib/t'
import { useCallback, useState, type ReactNode } from 'react'
import { useSWRConfig } from 'swr'
import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ME_KEY, useAuth } from '@/lib/auth'
import { cleanPhone, phoneError } from '@/lib/phone'
import { api } from '@/services/api'
import { tokenStorage } from '@/services/token'
import type { PhoneCheckDTO, UserDTO } from '@/types'
import { done } from '@/lib/done'
import { BusyIcon } from '@/components/done'

/** Saves the signed-in user's mobile number. */
export function PhoneForm({ initial = '', onSaved }: { initial?: string; onSaved: (check: PhoneCheckDTO) => void }) {
  const { mutate } = useSWRConfig()
  const [phone, setPhone] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function save(event: React.FormEvent) {
    event.preventDefault()
    const problem = phoneError(phone)
    setError(problem)
    if (problem) return
    setSaving(true)
    try {
      const check = await api.phoneCheck.save(cleanPhone(phone))
      await done(t('Number saved'))
      await mutate<UserDTO>([ME_KEY, tokenStorage.get()], (me) => me && { ...me, phone: check.phone }, { revalidate: false })
      onSaved(check)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('Please try again.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-3">
      <Label htmlFor="my-phone">{t('Mobile number')}</Label>
      <Input
        id="my-phone"
        type="tel"
        autoComplete="tel"
        autoFocus
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        maxLength={20}
        aria-invalid={Boolean(error)}
        aria-describedby="my-phone-note"
        placeholder="0917 123 4567"
        className="h-12"
      />
      {error ? <p role="alert" className="text-sm font-medium text-destructive">{error}</p> : null}
      <p id="my-phone-note" className="text-xs text-muted-foreground">{t('We only share it with the other person in your order, booking or gig.')}</p>
      <Button type="submit" className="h-12 w-full font-bold" disabled={saving}>
        {saving ? <BusyIcon /> : null}
        {t('Save number')}
      </Button>
    </form>
  )
}

/** Asks for a mobile number once, before the first order, booking or gig. Render `phoneGate` outside any <form>. */
export function usePhoneGate(): { ensurePhone: () => Promise<boolean>; phoneGate: ReactNode } {
  const { user } = useAuth()
  const [answer, setAnswer] = useState<((saved: boolean) => void) | null>(null)
  const hasPhone = Boolean(user?.phone)

  const ensurePhone = useCallback(
    () => (hasPhone ? Promise.resolve(true) : new Promise<boolean>((resolve) => setAnswer(() => resolve))),
    [hasPhone],
  )

  function finish(saved: boolean) {
    answer?.(saved)
    setAnswer(null)
  }

  return {
    ensurePhone,
    phoneGate: (
      <BottomSheetModal isOpen={answer !== null} onClose={() => finish(false)} title={t('What\'s your mobile number?')}>
        <div className="overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <PhoneForm onSaved={() => finish(true)} />
        </div>
      </BottomSheetModal>
    ),
  }
}
