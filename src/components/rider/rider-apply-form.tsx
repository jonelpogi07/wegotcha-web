import { t } from '@/lib/t'
import { useState } from 'react'
import { toast } from 'sonner'
import { GcashStatus } from '@/components/gcash-account'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { api } from '@/services/api'
import type { PartnerRiderDTO, RiderVehicleType } from '@/types'
import { celebrate } from '@/lib/done'
import { BusyIcon } from '@/components/done'

const VEHICLE_LABELS: Record<RiderVehicleType, string> = {
  MOTORCYCLE: t('Motorcycle'),
  BICYCLE: t('Bicycle'),
  E_BIKE: t('E-bike'),
  OTHER: t('Other'),
}

/** Apply to become a Partner Rider, or resubmit after a rejection. */
export function RiderApplyForm({ rider, onSaved }: { rider?: PartnerRiderDTO | null; onSaved: () => Promise<unknown> }) {
  const [vehicleType, setVehicleType] = useState<RiderVehicleType>(rider?.vehicleType ?? 'MOTORCYCLE')
  const [plateNumber, setPlateNumber] = useState(rider?.plateNumber ?? '')
  const [saving, setSaving] = useState(false)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (vehicleType === 'MOTORCYCLE' && !plateNumber.trim()) {
      toast.error(t('A motorcycle needs a plate number'))
      return
    }
    setSaving(true)
    try {
      const request = {
        vehicleType,
        plateNumber: plateNumber.trim() || null,
      }
      if (rider) await api.partnerRiders.resubmit(request)
      else await api.partnerRiders.apply(request)
      await celebrate(t('Your application is sent!'), { description: t('An admin will check it. We will tell you the result.') })
      await onSaved()
    } catch (cause) {
      toast.error(t('Could not send your application'), { description: cause instanceof Error ? cause.message : t('Please try again.') })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="rider-vehicle">{t('Vehicle')}</Label>
        <Select value={vehicleType} onValueChange={(value) => setVehicleType(value as RiderVehicleType)}>
          <SelectTrigger id="rider-vehicle" aria-label={t('Vehicle type')} className="h-11 w-full rounded-xl">
            <SelectValue>{VEHICLE_LABELS[vehicleType]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(VEHICLE_LABELS) as RiderVehicleType[]).map((type) => (
              <SelectItem key={type} value={type}>{VEHICLE_LABELS[type]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {vehicleType === 'MOTORCYCLE' ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="rider-plate">{t('Plate number')}</Label>
          <Input id="rider-plate" value={plateNumber} onChange={(event) => setPlateNumber(event.target.value)} maxLength={20} required />
        </div>
      ) : null}

      <GcashStatus need={t('An admin checks it with your application. Add it before you apply.')} />

      <Button type="submit" className="h-11 w-full font-bold" disabled={saving}>
        {saving ? <BusyIcon /> : null}
        {rider ? t('Send application again') : t('Apply as Partner Rider')}
      </Button>
    </form>
  )
}
