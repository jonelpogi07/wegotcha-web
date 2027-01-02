import { t } from '@/lib/t'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useSWRConfig } from 'swr'
import { toast } from 'sonner'
import { Calendar, Camera } from 'lucide-react'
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
import { Textarea } from '@/components/ui/textarea'
import { ToggleSwitch } from '@/components/ui/toggle-switch'
import { LocationSelect } from '@/components/ui/location-select'
import { ME_KEY } from '@/lib/auth'
import { formatMemberSince, RATE_TYPE_VIEW_LABELS, WEEKDAYS } from '@/lib/format'
import { api } from '@/services/api'
import { tokenStorage } from '@/services/token'
import { cn } from '@/lib/utils'
import { uploadProfileImage } from '@/lib/upload'
import type { GigsterRateType, UserDTO } from '@/types'
import { done } from '@/lib/done'
import { BusyIcon } from '@/components/done'

const RATE_TYPE_OPTIONS: GigsterRateType[] = ['hourly', 'per_gig', 'both']

function sortDays(days: string[]): string[] {
  return [...days].sort(
    (a, b) =>
      WEEKDAYS.indexOf(a as (typeof WEEKDAYS)[number]) - WEEKDAYS.indexOf(b as (typeof WEEKDAYS)[number]),
  )
}

export function EditProfileDialog({
  user,
  open,
  onOpenChange,
}: {
  user: UserDTO
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { mutate } = useSWRConfig()
  const fileRef = useRef<HTMLInputElement>(null)

  const [firstName, setFirstName] = useState(user.firstName ?? '')
  const [lastName, setLastName] = useState(user.lastName ?? '')
  const [barangay, setBarangay] = useState(user.barangay ?? '')
  const [city, setCity] = useState(user.city ?? '')
  const [bio, setBio] = useState(user.bio ?? '')
  const [viber, setViber] = useState(user.viberNumber ?? '')
  const [whatsapp, setWhatsapp] = useState(user.whatsappNumber ?? '')
  const [messenger, setMessenger] = useState(user.messengerUsername ?? '')
  const [telegram, setTelegram] = useState(user.telegram ?? '')
  const [profileImage, setProfileImage] = useState<string | null>(user.profileImage ?? user.avatarUrl ?? null)
  const [availableDays, setAvailableDays] = useState<string[]>(() => sortDays(user.availableDays ?? []))
  const [rateType, setRateType] = useState<GigsterRateType>(user.rateType ?? 'both')
  const [isNegotiable, setIsNegotiable] = useState<boolean>(user.isNegotiable ?? false)
  const [saving, setSaving] = useState(false)
  const [firstNameError, setFirstNameError] = useState<string | null>(null)

  const memberSince = formatMemberSince(user.createdAt)
  const anytimeActive = availableDays.length >= WEEKDAYS.length

  function toggleAnytime() {
    setAvailableDays(anytimeActive ? [] : [...WEEKDAYS])
  }

  useEffect(() => {
    if (!open) return
    setFirstName(user.firstName ?? '')
    setLastName(user.lastName ?? '')
    setBarangay(user.barangay ?? '')
    setCity(user.city ?? '')
    setBio(user.bio ?? '')
    setViber(user.viberNumber ?? '')
    setWhatsapp(user.whatsappNumber ?? '')
    setMessenger(user.messengerUsername ?? '')
    setTelegram(user.telegram ?? '')
    setProfileImage(user.profileImage ?? user.avatarUrl ?? null)
    setAvailableDays(sortDays(user.availableDays ?? []))
    setRateType(user.rateType ?? 'both')
    setIsNegotiable(user.isNegotiable ?? false)
  }, [open, user])

  async function onPickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    try {
      setProfileImage(await uploadProfileImage(file))
    } catch (err) {
      toast.error(t('Could not update photo'), {
        description: err instanceof Error ? err.message : t('Please try again.'),
      })
    }
    // Cleared after a failure too, so the same file can be picked again.
    input.value = ''
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const trimmedFirstName = firstName.trim()
    if (!trimmedFirstName) {
      setFirstNameError(t('First name is required'))
      return
    }
    setFirstNameError(null)
    setSaving(true)
    try {
      await api.users.updateMe({
        firstName: trimmedFirstName,
        lastName: lastName.trim(),
        barangay: barangay.trim(),
        city: city.trim(),
        bio,
        viberNumber: viber,
        whatsappNumber: whatsapp,
        messengerUsername: messenger,
        telegram,
        profileImage: profileImage ?? '',
        availableDays: sortDays(availableDays),
        rateType,
        isNegotiable,
      })
      // Re-fetch GET /users/me so the view reflects the persisted state immediately.
      await mutate([ME_KEY, tokenStorage.get()])
      await done(t('Profile updated'), { description: t('Your changes are now visible to posters and applicants.') })
      onOpenChange(false)
    } catch (err) {
      toast.error(t('Could not save profile'), {
        description: err instanceof Error ? err.message : t('Please check your details and try again.'),
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <form onSubmit={save} className="flex min-w-0 max-w-full flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{t('Edit profile')}</DialogTitle>
            <DialogDescription>{t('This is what posters see when you send a pitch.')}</DialogDescription>
          </DialogHeader>

          <div className="flex items-center gap-3">
            <div className="relative size-16 shrink-0 overflow-hidden rounded-full bg-secondary">
              {profileImage ? (
                <img src={profileImage} alt="" className="size-full object-cover" />
              ) : (
                <span className="flex size-full items-center justify-center text-lg font-semibold text-muted-foreground">
                  {`${firstName[0] ?? ''}${lastName[0] ?? ''}`.toUpperCase() || '?'}
                </span>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPickImage} />
              <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                <Camera aria-hidden="true" />
                {t('Change photo')}
              </Button>
              {profileImage ? (
                <button
                  type="button"
                  onClick={() => setProfileImage(null)}
                  className="text-left text-xs text-destructive-ink hover:underline"
                >
                  {t('Remove photo')}
                </button>
              ) : null}
            </div>
          </div>

          <div className="grid min-w-0 max-w-full grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5 min-w-0 w-full">
              <Label htmlFor="ep-firstName">{t('First name')}</Label>
              <Input
                id="ep-firstName"
                value={firstName}
                onChange={(e) => {
                  setFirstName(e.target.value)
                  if (firstNameError) setFirstNameError(null)
                }}
                required
                minLength={1}
                className="w-full"
                aria-invalid={Boolean(firstNameError)}
              />
              {firstNameError && (
                <p className="text-xs font-medium text-destructive" role="alert">
                  {firstNameError}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-1.5 min-w-0 w-full">
              <Label htmlFor="ep-lastName">{t('Last name')}</Label>
              <Input
                id="ep-lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                minLength={1}
                className="w-full"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5 min-w-0 w-full">
            <Label htmlFor="ep-email">{t('Email')}</Label>
            <Input id="ep-email" value={user.email ?? ''} disabled readOnly />
            <p className="text-xs text-muted-foreground">{t('Email is tied to your account and cannot be changed here.')}</p>
          </div>

          <div className="flex flex-col gap-1.5 min-w-0 w-full">
            <Label htmlFor="ep-phone">{t('Phone')}</Label>
            <Input
              id="ep-phone"
              type="tel"
              value={user.phone ?? ''}
              disabled
              readOnly
              className="w-full bg-muted text-muted-foreground"
              placeholder={t('Not added yet')}
            />
            {user.phoneVerified ? (
              <p className="text-xs text-muted-foreground">{t('Your number is verified. Contact support to change it.')}</p>
            ) : (
              <Link to="/verify-phone" className="w-fit text-xs font-semibold underline">{user.phone ? t('Change or verify my number') : t('Add my number')}</Link>
            )}
          </div>

          <div className="flex flex-col gap-1.5 min-w-0 w-full">
            <Label htmlFor="ep-location">{t('Barangay / City')}</Label>
            <LocationSelect
              id="ep-location"
              value={`${barangay}|${city}`}
              onValueChange={(value) => {
                const [b, c] = value.split('|')
                setBarangay(b)
                setCity(c)
              }}
              ariaLabel={t('Barangay / City')}
              className="h-11"
            />
          </div>

          <div className="flex flex-col gap-1.5 min-w-0 w-full">
            <Label htmlFor="ep-bio">{t('Short bio')}</Label>
            <Textarea
              id="ep-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              placeholder={t('Ano ang mga kaya mong gawin?')}
              className="w-full min-w-0 max-w-full text-sm break-words whitespace-pre-wrap [overflow-wrap:anywhere]"
            />
          </div>

          <fieldset className="flex min-w-0 flex-col gap-3 rounded-lg border border-border p-3">
            <legend className="px-1 text-sm font-medium">{t('Viber, WhatsApp, Messenger and Telegram')}</legend>
            <p className="text-xs text-muted-foreground">{t('Optional. Only the other person in an accepted gig can see these.')}</p>
            {user.phone && (viber !== user.phone || whatsapp !== user.phone) ? (
              <Button type="button" variant="outline" className="h-auto min-h-11 whitespace-normal" onClick={() => { setViber(user.phone ?? ''); setWhatsapp(user.phone ?? '') }}>
                {t('Use my phone number for Viber and WhatsApp')}
              </Button>
            ) : null}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ep-viber">{t('Viber number')}</Label>
              <Input id="ep-viber" type="tel" inputMode="tel" placeholder="09XXXXXXXXX" value={viber} onChange={(e) => setViber(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ep-whatsapp">{t('WhatsApp number')}</Label>
              <Input id="ep-whatsapp" type="tel" inputMode="tel" placeholder="09XXXXXXXXX" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ep-messenger">{t('Messenger username or Facebook profile link')}</Label>
              <Input id="ep-messenger" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="juan.delacruz" value={messenger} onChange={(e) => setMessenger(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ep-telegram">{t('Telegram username or number')}</Label>
              <Input id="ep-telegram" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="@juan_dc" value={telegram} onChange={(e) => setTelegram(e.target.value)} />
            </div>
          </fieldset>

          <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
            {t('Skills come from your gigster services. Add or edit them in Profile, then My gigster work.')}
          </p>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-sm font-medium">{t('Preferred rate type')}</legend>
            <p className="text-xs text-muted-foreground">{t('How you prefer to be paid — shown as a tag, no amounts.')}</p>
            <div className="flex flex-nowrap gap-1.5" role="group" aria-label={t('Preferred rate type')}>
              {RATE_TYPE_OPTIONS.map((value) => {
                const active = rateType === value
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRateType(value)}
                    className={cn(
                      'shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                      active
                        ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                        : 'border-border bg-card text-foreground hover:border-foreground/30',
                    )}
                  >
                    {RATE_TYPE_VIEW_LABELS[value]}
                  </button>
                )
              })}
            </div>
          </fieldset>

          <div className="flex items-center justify-between gap-2 rounded-lg border border-border p-3">
            <span className="flex flex-col">
              <span id="profile-negotiable-label" className="text-sm font-medium">{t('Negotiable rate')}</span>
              <span className="text-xs text-muted-foreground">{t('Let posters know your rate can be discussed.')}</span>
            </span>
            <ToggleSwitch
              aria-labelledby="profile-negotiable-label"
              checked={isNegotiable}
              onChange={setIsNegotiable}
            />
          </div>

          <fieldset className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <legend className="mb-0 flex items-center gap-1.5 text-sm font-medium">
                <Calendar className="size-3.5" aria-hidden="true" />
                {t('Working days')}
              </legend>
              <button
                type="button"
                onClick={toggleAnytime}
                className={cn(
                  'shrink-0 rounded-full border px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  anytimeActive
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                    : 'border-border bg-card text-muted-foreground hover:border-foreground/30',
                )}
                aria-pressed={anytimeActive}
              >
                {t('Anytime')}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">{t('Select the days you\'re available for gigs')}</p>
            <div className="flex flex-nowrap gap-1" role="group" aria-label={t('Working days')}>
              {WEEKDAYS.map((day) => {
                const active = availableDays.includes(day)
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() =>
                      setAvailableDays((prev) =>
                        prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
                      )
                    }
                    className={cn(
                      'shrink-0 rounded-full border px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                      active
                        ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                        : 'border-border bg-card text-foreground hover:border-foreground/30',
                    )}
                    aria-pressed={active}
                  >
                    {day}
                  </button>
                )
              })}
            </div>
          </fieldset>

          {memberSince ? <p className="text-xs text-muted-foreground">{t('Member since {0}', memberSince)}</p> : null}

          <DialogFooter>
            <Button type="submit" className="h-11 w-full min-h-[44px]" disabled={saving}>
              {saving ? <BusyIcon /> : null}
              {t('Save changes')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}