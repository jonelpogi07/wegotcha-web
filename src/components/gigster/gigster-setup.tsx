import { t } from '@/lib/t'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useSWRConfig } from 'swr'
import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useMyGigsterServices, useMyIdCheck, useMyMerchant, useMyServiceProvider, useRefreshAll } from '@/hooks/use-api'
import { ME_KEY, useAuth } from '@/lib/auth'
import { CATEGORY_LABELS, WEEKDAYS } from '@/lib/format'
import { needsGigsterSetup, SETUP_SKILLS, setupServices } from '@/lib/gigster-setup'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'
import { tokenStorage } from '@/services/token'
import type { JobCategory } from '@/types'
import { celebrate } from '@/lib/done'
import { BusyIcon } from '@/components/done'

/** Invites a person with nothing listed yet to say what they do. Hidden for everyone else. */
export function GigsterSetupCard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { data: services } = useMyGigsterServices()
  const { data: merchant } = useMyMerchant()
  const { data: provider } = useMyServiceProvider()
  const { data: idCheck } = useMyIdCheck()
  const [open, setOpen] = useState(false)
  if (!user || !idCheck || !needsGigsterSetup({ services, merchant, provider })) return null
  const approved = idCheck.status === 'APPROVED'
  const waiting = idCheck.status === 'PENDING'

  return (
    <>
      <section aria-labelledby="gigster-setup-heading" className="flex flex-col items-start gap-3 rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-4">
        <div>
          <h2 id="gigster-setup-heading" className="text-sm font-bold text-[var(--accent-ink)]">{t('Let clients book you')}</h2>
          <p className="text-sm">
            {approved
              ? t('Say what you can do, your price and your free days. It takes about a minute.')
              : waiting
                ? t('Your ID is waiting for review. Once it is approved, you can list what you do here.')
                : t('Verify your ID first, then list what you can do.')}
          </p>
        </div>
        {waiting ? null : (
          <Button className="h-11 px-5 font-bold" onClick={() => (approved ? setOpen(true) : navigate('/verify-id'))}>
            {approved ? t('Set up now') : t('Verify my ID')}
          </Button>
        )}
      </section>
      {open ? <SetupSheet startDays={user.availableDays ?? []} onClose={() => setOpen(false)} /> : null}
    </>
  )
}

function SetupSheet({ startDays, onClose }: { startDays: string[]; onClose: () => void }) {
  const { mutate } = useSWRConfig()
  const navigate = useNavigate()
  const refreshAll = useRefreshAll()
  const [rates, setRates] = useState<Partial<Record<JobCategory, string>>>({})
  const [days, setDays] = useState(startDays)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const lock = useRef(false) // flips at once so a double tap cannot save twice
  const saved = useRef(new Set<JobCategory | null>()) // a retry sends only what is not saved yet
  const picked = Object.keys(rates) as JobCategory[]
  const anytime = days.length >= WEEKDAYS.length

  function toggleSkill(skill: JobCategory) {
    if (saved.current.has(skill)) return
    setRates(({ [skill]: old, ...rest }) => (old === undefined ? { ...rest, [skill]: '' } : rest))
  }

  function toggleDay(day: string) {
    setDays((now) => anytime ? [day] : WEEKDAYS.filter((d) => (d === day) !== now.includes(d)))
  }

  /** Closed halfway: show what was already saved. */
  function close() {
    if (saving) return
    onClose()
    if (saved.current.size) void refreshAll()
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (lock.current) return
    const services = setupServices(rates)
    if (!picked.length) return setError(t('Tap at least one thing you can do.'))
    if (!services) return setError(t('Type your price for each one.'))
    if (!days.length) return setError(t('Tap the days you are free, or Anytime.'))
    lock.current = true
    setSaving(true)
    setError(null)
    try {
      // An earlier try may have saved some without us hearing back: never send those twice.
      for (const service of await api.users.myGigsterServices()) saved.current.add(service.skill)
      await api.users.updateMe({ availableDays: days })
      for (const service of services) {
        if (saved.current.has(service.skill)) continue
        await api.users.addGigsterService(service)
        saved.current.add(service.skill)
      }
      await celebrate(t('Clients can now book you!'), { description: t('You now show in the Gigsters tab.'), action: { label: t('See how clients see me'), onPress: () => navigate('/profile/preview') } })
      onClose()
      await Promise.all([mutate([ME_KEY, tokenStorage.get()]), refreshAll()])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('Please try again.'))
    } finally {
      lock.current = false
      setSaving(false)
    }
  }

  const chip = (text: string, active: boolean, onClick: () => void) => (
    <button
      key={text}
      type="button"
      aria-pressed={active}
      disabled={saving}
      onClick={() => { setError(null); onClick() }}
      className={cn('min-h-10 rounded-full border px-3.5 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50', active ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)]' : 'border-border')}
    >
      {text}
    </button>
  )

  return (
    <BottomSheetModal isOpen onClose={close} title={t('Let clients book you')}>
      <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-4">
          <fieldset className="space-y-2">
            <legend className="text-sm font-bold">{t('What can you do?')}</legend>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(SETUP_SKILLS) as JobCategory[]).map((skill) => chip(CATEGORY_LABELS[skill], rates[skill] !== undefined, () => toggleSkill(skill)))}
            </div>
          </fieldset>
          {picked.length ? (
            <fieldset className="space-y-2">
              <legend className="text-sm font-bold">{t('How much do you charge?')}</legend>
              {picked.map((skill) => (
                <div key={skill} className="flex items-center gap-2">
                  <Label htmlFor={`setup-rate-${skill}`} className="min-w-0 flex-1 font-normal">{CATEGORY_LABELS[skill]}</Label>
                  <span className="font-bold text-muted-foreground" aria-hidden="true">₱</span>
                  <Input
                    id={`setup-rate-${skill}`}
                    inputMode="numeric"
                    placeholder="500"
                    value={rates[skill]}
                    disabled={saving}
                    onChange={(event) => { const rate = event.target.value.replace(/\D/g, '').slice(0, 6); setError(null); setRates((now) => ({ ...now, [skill]: rate })) }}
                    className="h-11 w-28 font-bold"
                  />
                </div>
              ))}
            </fieldset>
          ) : null}
          <fieldset className="space-y-2">
            <legend className="text-sm font-bold">{t('When are you free?')}</legend>
            <div className="flex flex-wrap gap-2">
              {chip(t('Anytime'), anytime, () => setDays(anytime ? [] : [...WEEKDAYS]))}
              {WEEKDAYS.map((day) => chip(t(day), !anytime && days.includes(day), () => toggleDay(day)))}
            </div>
          </fieldset>
          <p className="text-xs text-muted-foreground">{t('New gig alerts will follow these skills and days. You can add photos and details later in My gigster services.')}</p>
        </div>
        <div className="shrink-0 space-y-2 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {error ? <p role="alert" className="text-sm font-medium text-destructive">{error}</p> : null}
          <Button className="h-12 w-full font-bold" type="submit" disabled={saving}>
            {saving ? <BusyIcon /> : null}
            {t('Save')}
          </Button>
        </div>
      </form>
    </BottomSheetModal>
  )
}
