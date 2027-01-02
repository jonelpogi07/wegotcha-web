import { useEffect, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { DatePicker } from '@/components/ui/date-picker'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ToggleSwitch } from '@/components/ui/toggle-switch'
import { limitValue, settingsForm } from '@/lib/admin-settings'
import { api } from '@/services/api'
import { uploadTopupProof } from '@/lib/upload'
import type { SystemSettingsDTO, UpdateSystemSettingsRequest } from '@/types'

type NumericSettingField =
  | 'newAccountFreeGigCoins'
  | 'standardScreeningUnlockCost'
  | 'minGigRate'
  | 'gcashGigCoinsPerPhp'
  | 'gigsterFeePercent'
  | 'inviteInviterCoins'
  | 'inviteFriendCoins'

const sanitizeNumber = (value: string | number | undefined) =>
  Math.max(0, Math.floor(Number(value) || 0))

type RiderNumberField =
  | 'riderBaseFee'
  | 'riderBaseKm'
  | 'riderFeePerTenthKm'
  | 'riderMaxKm'
  | 'codUnlockOrders'
  | 'codMaxOrderTotal'
  | 'merchantResponseMinutes'
  | 'paymentWindowMinutes'
  | 'riderSearchMinutes'
  | 'riderDispatchRadiusKm'
  | 'riderDispatchExclusiveMinutes'
  | 'riderMaxActiveOrders'
  | 'riderConfirmMinutes'
  | 'riderStaleHours'

const RIDER_FIELDS: { key: RiderNumberField; label: string; hint: string; decimal?: boolean }[] = [
  { key: 'riderBaseFee', label: 'Base fee (₱)', hint: 'Charged for the first 2 km.' },
  { key: 'riderBaseKm', label: 'Base distance (km)', hint: 'Distance the base fee covers.', decimal: true },
  { key: 'riderFeePerTenthKm', label: 'Fee per extra 0.1 km (₱)', hint: 'Added after the base distance.' },
  { key: 'riderMaxKm', label: 'Max delivery distance (km)', hint: 'Farther orders are refused.', decimal: true },
  { key: 'codUnlockOrders', label: 'Cash on delivery after (orders)', hint: 'Delivered orders a customer needs first.' },
  { key: 'codMaxOrderTotal', label: 'Highest cash on delivery order (₱)', hint: 'Largest order a rider fronts.' },
  { key: 'merchantResponseMinutes', label: 'Store reply window (min)', hint: 'Before the order expires.' },
  { key: 'paymentWindowMinutes', label: 'Payment window (min)', hint: 'Before an unpaid order is cancelled.' },
  { key: 'riderSearchMinutes', label: 'Rider search window (min)', hint: 'Before the order expires.' },
  { key: 'riderDispatchRadiusKm', label: 'Dispatch radius (km)', hint: 'Riders this close see the order.', decimal: true },
  { key: 'riderDispatchExclusiveMinutes', label: 'Nearest riders first (min)', hint: 'Only riders within 2 km see it first.' },
  { key: 'riderMaxActiveOrders', label: 'Max active orders per rider', hint: 'Default 1.' },
  { key: 'riderConfirmMinutes', label: 'Payment confirm window (min)', hint: 'Before the order is flagged.' },
  { key: 'riderStaleHours', label: 'Stale order flag (hours)', hint: 'No status change for this long.' },
]

const riderInputsFrom = (value: SystemSettingsDTO): Record<RiderNumberField, string> =>
  Object.fromEntries(RIDER_FIELDS.map((field) => [field.key, String(value[field.key])])) as Record<RiderNumberField, string>

const EMPTY_RIDER_INPUTS = Object.fromEntries(RIDER_FIELDS.map((field) => [field.key, ''])) as Record<RiderNumberField, string>

export function AdminSettingsTab() {
  const [settings, setSettings] = useState<SystemSettingsDTO | null>(null)
  const [form, setForm] = useState<UpdateSystemSettingsRequest>({})
  const [numberInputs, setNumberInputs] = useState<Record<NumericSettingField, string>>({
    newAccountFreeGigCoins: '',
    standardScreeningUnlockCost: '',
    minGigRate: '',
    gcashGigCoinsPerPhp: '',
    gigsterFeePercent: '',
    inviteInviterCoins: '',
    inviteFriendCoins: '',
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [riderInputs, setRiderInputs] = useState<Record<RiderNumberField, string>>(EMPTY_RIDER_INPUTS)
  const [qrFileInput, setQrFileInput] = useState<HTMLInputElement | null>(null)
  const [qrPending, setQrPending] = useState<string | null | undefined>(undefined)
  const [qrPreview, setQrPreview] = useState<string | null>(null)
  const [uploadingQr, setUploadingQr] = useState(false)
  const [displayQrFileInput, setDisplayQrFileInput] = useState<HTMLInputElement | null>(null)
  const [displayQrPending, setDisplayQrPending] = useState<string | null | undefined>(undefined)
  const [displayQrPreview, setDisplayQrPreview] = useState<string | null>(null)
  const [uploadingDisplayQr, setUploadingDisplayQr] = useState(false)

  useEffect(() => {
    let active = true
    api.admin.getSettings()
      .then((value) => {
        if (!active) return
        setSettings(value)
        setForm(settingsForm(value))
        setNumberInputs({
          newAccountFreeGigCoins: String(value.newAccountFreeGigCoins),
          standardScreeningUnlockCost: String(value.standardScreeningUnlockCost),
          minGigRate: String(value.minGigRate),
          gcashGigCoinsPerPhp: String(value.gcashGigCoinsPerPhp),
          gigsterFeePercent: String(value.gigsterFeePercent),
          inviteInviterCoins: String(value.inviteInviterCoins),
          inviteFriendCoins: String(value.inviteFriendCoins),
        })
        setRiderInputs(riderInputsFrom(value))
        setQrPreview(value.gcashQrUrl ?? null)
        setDisplayQrPreview(value.displayQrUrl ?? null)
      })
      .catch((cause) => toast.error('Could not load settings', {
        description: cause instanceof Error ? cause.message : 'Please try again.',
      }))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [])

  async function handleSave() {
    setSaving(true)
    try {
      const sanitizedForm: UpdateSystemSettingsRequest = {
        ...form,
        newAccountFreeGigCoins: sanitizeNumber(numberInputs.newAccountFreeGigCoins),
        standardScreeningUnlockCost: sanitizeNumber(numberInputs.standardScreeningUnlockCost),
        minGigRate: sanitizeNumber(numberInputs.minGigRate),
        gcashGigCoinsPerPhp: Math.max(1, sanitizeNumber(numberInputs.gcashGigCoinsPerPhp)),
        gigsterFeePercent: Math.min(50, sanitizeNumber(numberInputs.gigsterFeePercent)),
        inviteInviterCoins: sanitizeNumber(numberInputs.inviteInviterCoins),
        inviteFriendCoins: sanitizeNumber(numberInputs.inviteFriendCoins),
        ...Object.fromEntries(RIDER_FIELDS.map((field) => {
          const raw = Number(riderInputs[field.key])
          const safe = Number.isFinite(raw) && raw >= 0 ? raw : 0
          return [field.key, field.decimal ? safe : Math.floor(safe)]
        })),
      }
      if (qrPending !== undefined) {
        sanitizedForm.gcashQrUrl = qrPending
      }
      if (displayQrPending !== undefined) {
        sanitizedForm.displayQrUrl = displayQrPending
      }
      const updated = await api.admin.updateSettings(sanitizedForm)
      setSettings(updated)
      setForm(settingsForm(updated))
      setNumberInputs({
        newAccountFreeGigCoins: String(updated.newAccountFreeGigCoins),
        standardScreeningUnlockCost: String(updated.standardScreeningUnlockCost),
        minGigRate: String(updated.minGigRate),
        gcashGigCoinsPerPhp: String(updated.gcashGigCoinsPerPhp),
        gigsterFeePercent: String(updated.gigsterFeePercent),
        inviteInviterCoins: String(updated.inviteInviterCoins),
        inviteFriendCoins: String(updated.inviteFriendCoins),
      })
      setRiderInputs(riderInputsFrom(updated))
      setQrPending(undefined)
      setQrPreview(updated.gcashQrUrl ?? null)
      setDisplayQrPending(undefined)
      setDisplayQrPreview(updated.displayQrUrl ?? null)
      toast.success('Settings saved')
    } catch (cause) {
      toast.error('Failed to save settings', {
        description: cause instanceof Error ? cause.message : 'Please try again.',
      })
    } finally {
      setSaving(false)
    }
  }

  async function onPickQr(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    setUploadingQr(true)
    try {
      const url = await uploadTopupProof(file)
      setQrPending(url)
      setQrPreview(url)
      toast.success('QR code uploaded')
    } catch (cause) {
      toast.error('Could not upload QR code', {
        description: cause instanceof Error ? cause.message : 'Please try again.',
      })
    } finally {
      setUploadingQr(false)
      event.target.value = ''
    }
  }

  function clearQr() {
    setQrPending('')
    setQrPreview(settings?.gcashQrUrl ?? null)
  }

  async function onPickDisplayQr(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    setUploadingDisplayQr(true)
    try {
      const url = await uploadTopupProof(file)
      setDisplayQrPending(url)
      setDisplayQrPreview(url)
      toast.success('Display QR uploaded')
    } catch (cause) {
      toast.error('Could not upload Display QR', { description: cause instanceof Error ? cause.message : 'Please try again.' })
    } finally {
      setUploadingDisplayQr(false)
      event.target.value = ''
    }
  }

  function clearDisplayQr() {
    setDisplayQrPending('')
    setDisplayQrPreview(settings?.displayQrUrl ?? null)
  }

  function setNumber(field: NumericSettingField, value: string) {
    const digits = value.replace(/\D/g, '')
    const cleanInput = digits.replace(/^0+(?=\d)/, '')
    setNumberInputs((current) => ({ ...current, [field]: cleanInput }))
    setForm((current) => ({ ...current, [field]: sanitizeNumber(cleanInput) }))
  }

  function normalizeNumber(field: NumericSettingField) {
    const normalized = String(sanitizeNumber(numberInputs[field]))
    setNumberInputs((current) => ({ ...current, [field]: normalized }))
    setForm((current) => ({ ...current, [field]: sanitizeNumber(normalized) }))
  }

  const hasQr = Boolean(settings?.gcashQrUrl || qrPreview)

  if (loading) return <p className="px-4 py-6 text-sm text-muted-foreground">Loading settings...</p>
  if (!settings) return <p className="px-4 py-6 text-sm text-destructive">Could not load settings.</p>

  const numberField = (field: NumericSettingField, label: string, hint?: string) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`setting-${field}`}>{label}</Label>
      <Input id={`setting-${field}`} type="text" inputMode="numeric" className="h-11"
        value={numberInputs[field]}
        onChange={(event) => setNumber(field, event.target.value)}
        onBlur={() => normalizeNumber(field)} />
      {hint ? <p className="text-xs text-pretty text-muted-foreground">{hint}</p> : null}
    </div>
  )

  const limitField = (field: 'maxActiveGigs' | 'gigPhotosPerDay' | 'profilePhotosPerDay' | 'reviewPhotosPerDay', label: string, hint: string) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`setting-${field}`}>{label}</Label>
      <Input id={`setting-${field}`} type="text" inputMode="numeric" className="h-11" placeholder="No limit"
        value={form[field] || ''}
        onChange={(event) => setForm((current) => ({ ...current, [field]: limitValue(event.target.value) }))} />
      <p className="text-xs text-pretty text-muted-foreground">{hint}</p>
    </div>
  )

  return (
    <div className="flex max-w-3xl flex-col px-4">
      <Group title="GigCoins and fees">
        {numberField('newAccountFreeGigCoins', 'Free GigCoins after ID approval')}
        {numberField('gigsterFeePercent', 'Gigster fee when a gig is completed (%)', 'Percent of the gig price, from 0 to 50, taken from the gigster in GigCoins. A change counts for gigs hired after you save.')}
        {numberField('gcashGigCoinsPerPhp', 'GigCoins for every ₱1 paid', 'Used for GCash top-ups. Minimum 1.')}
      </Group>
      <Group title="Invite a friend" body="Paid once, after both IDs are approved and the friend finishes a first order, gig or stay with someone else. Both at 0 switches invites off.">
        {numberField('inviteInviterCoins', 'GigCoins for the person who invites')}
        {numberField('inviteFriendCoins', 'GigCoins for the new friend')}
      </Group>
      <Group title="Gigs and photos">
        {numberField('minGigRate', 'Lowest gig pay (₱)', 'A client cannot post a gig for less.')}
        {limitField('maxActiveGigs', 'Active gigs per person', 'Open or ongoing gigs one person can have. Empty means no limit.')}
        {limitField('gigPhotosPerDay', 'Gig photo uploads a day per person', 'Starts again at midnight. Empty means no limit.')}
        {limitField('profilePhotosPerDay', 'Profile photo uploads a day per person', 'Starts again at midnight. Empty means no limit.')}
        {limitField('reviewPhotosPerDay', 'Review photo uploads a day per person', 'For ratings of gigs, orders and stays. Empty means no limit.')}
      </Group>
      <Group title="Delivery">
        {RIDER_FIELDS.map((field) => (
          <div key={field.key} className="flex flex-col gap-1.5">
            <Label htmlFor={`rider-${field.key}`}>{field.label}</Label>
            <Input
              id={`rider-${field.key}`}
              type="text"
              className="h-11"
              inputMode={field.decimal ? 'decimal' : 'numeric'}
              value={riderInputs[field.key]}
              onChange={(event) => {
                const clean = event.target.value.replace(field.decimal ? /[^\d.]/g : /\D/g, '')
                setRiderInputs((current) => ({ ...current, [field.key]: clean }))
              }}
            />
            <p className="text-xs text-muted-foreground">{field.hint}</p>
          </div>
        ))}
      </Group>
      <Group title="What is switched on">
        {([
          ['merchantsEnabled', 'Stores'],
          ['ridersEnabled', 'Riders'],
          ['riderNearRequired', 'Take store orders only when a rider is near'],
          ['servicesEnabled', 'Services'],
          ['propertiesEnabled', 'Stays'],
        ] as const).map(([field, label]) => (
          <label key={field} className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
            <span id={`setting-${field}`} className="text-sm font-medium">{label}</span>
            <ToggleSwitch
              aria-labelledby={`setting-${field}`}
              checked={Boolean(form[field])}
              onChange={(checked) => setForm((current) => ({ ...current, [field]: checked }))}
            />
          </label>
        ))}
      </Group>
      <Group title="Payment details" body="Shown to people who top up. They pay this GCash account and send the reference number, then an admin checks it.">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="gcash-qr">GCash QR Code Image</Label>
            <div className="flex items-center gap-3">
              {qrPreview ? (
                <>
                  <img
                    id="gcash-qr-preview"
                    src={qrPreview}
                    alt="GCash QR code"
                    className="size-24 rounded border border-border object-contain bg-white"
                  />
                  <div className="flex flex-col gap-1.5">
                    <Button
                      id="gcash-qr-change"
                      variant="outline"
                      className="h-11"
                      onClick={() => qrFileInput?.click()}
                      disabled={uploadingQr}
                    >
                      Change image
                    </Button>
                    <Button
                      id="gcash-qr-clear"
                      variant="destructive"
                      className="h-11"
                      onClick={clearQr}
                      disabled={!hasQr || uploadingQr}
                    >
                      Clear image
                    </Button>
                  </div>
                </>
              ) : (
                <Button
                  id="gcash-qr-upload"
                  variant="outline"
                  className="h-11"
                  onClick={() => qrFileInput?.click()}
                  disabled={uploadingQr}
                >
                  Upload QR code image
                </Button>
              )}
              <input
                ref={el => setQrFileInput(el)}
                id="gcash-qr-file"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onPickQr}
              />
            </div>
            {uploadingQr && <p className="text-xs text-muted-foreground">Uploading QR image...</p>}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="display-qr">Display QR (cropped)</Label>
            <div className="flex items-center gap-3">
              {displayQrPreview ? (
                <>
                  <img src={displayQrPreview} alt="Display QR" className="size-24 rounded border border-border object-contain bg-white" />
                  <div className="flex flex-col gap-1.5">
                    <Button variant="outline" className="h-11" onClick={() => displayQrFileInput?.click()} disabled={uploadingDisplayQr}>Change image</Button>
                    <Button variant="destructive" className="h-11" onClick={clearDisplayQr} disabled={uploadingDisplayQr}>Clear image</Button>
                  </div>
                </>
              ) : (
                <Button variant="outline" className="h-11" onClick={() => displayQrFileInput?.click()} disabled={uploadingDisplayQr}>Upload Display QR</Button>
              )}
              <input ref={el => setDisplayQrFileInput(el)} id="display-qr-file" type="file" accept="image/*" className="hidden" onChange={onPickDisplayQr} />
            </div>
            {uploadingDisplayQr && <p className="text-xs text-muted-foreground">Uploading Display QR...</p>}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="gcash-account-name">GCash Account Name (optional)</Label>
              <Input
                id="gcash-account-name"
                value={form.gcashAccountName ?? ''}
                onChange={(event) => setForm((current) => ({ ...current, gcashAccountName: event.target.value }))}
                placeholder="e.g. Juan Dela Cruz"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gcash-mobile-number">GCash Mobile Number (optional)</Label>
              <Input
                id="gcash-mobile-number"
                type="tel"
                inputMode="tel"
                value={form.gcashMobileNumber ?? ''}
                onChange={(event) => setForm((current) => ({ ...current, gcashMobileNumber: event.target.value }))}
                placeholder="e.g. 0917 123 4567"
              />
            </div>
          </div>
      </Group>
      <Group title="Reports">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="count-from">Count from</Label>
          <DatePicker id="count-from" value={form.countFrom ?? ''} placeholder="Count everything" className="h-11" onChange={(countFrom) => setForm((current) => ({ ...current, countFrom }))} />
          <p className="text-xs text-pretty text-muted-foreground">Accounts and work before this date are left out of Numbers.</p>
        </div>
      </Group>
      <div className="sticky -bottom-[15px] -mx-4 border-t border-border bg-card px-4 py-3 md:bottom-0">
        <Button onClick={() => void handleSave()} disabled={saving} className="h-12 w-full font-bold sm:w-56">
          {saving ? 'Saving…' : 'Save settings'}
        </Button>
      </div>
    </div>
  )
}

function Group({ title, body, children }: { title: string; body?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-b border-border py-6 last-of-type:border-b-0">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-bold">{title}</h2>
        {body ? <p className="text-sm text-pretty text-muted-foreground">{body}</p> : null}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  )
}
