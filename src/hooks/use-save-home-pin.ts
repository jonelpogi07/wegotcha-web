import { t } from '@/lib/t'
import { useSWRConfig } from 'swr'
import { toast } from 'sonner'
import { ME_KEY, useAuth } from '@/lib/auth'
import { savesBarangay, shouldSaveHomePin } from '@/lib/venue'
import { tokenStorage } from '@/services/token'
import { api } from '@/services/api'
import type { Pin } from '@/types'

/** After a successful booking or order, keep its place as the home pin when the user ticked the box. Never throws.
 * A `locationKey` (barangay|city) is kept too when the account has no barangay yet, so the next form starts filled in. */
export function useSaveHomePin() {
  const { user } = useAuth()
  const { mutate } = useSWRConfig()
  return async function saveHomePin(pin: Pin | null, saveAsHome: boolean, locationKey?: string): Promise<void> {
    if (!pin || !user) return
    const homePin = user.homeLat != null && user.homeLng != null ? { lat: user.homeLat, lng: user.homeLng } : null
    const savePin = shouldSaveHomePin({ hasHome: homePin !== null, saveAsHome })
    const saveBarangay = Boolean(locationKey) && savesBarangay({ hasBarangay: Boolean(user.barangay), homePin, pin, saveAsHome })
    if (!savePin && !saveBarangay) return
    try {
      if (savePin) await api.users.updateMyLocation({ lat: pin.lat, lng: pin.lng })
      if (saveBarangay && locationKey) {
        const [barangay, city] = locationKey.split('|')
        await api.users.updateMe({ barangay, city })
      }
      await mutate([ME_KEY, tokenStorage.get()])
    } catch {
      toast.error(t('Could not save your home pin'), { description: t('You can set it later in Profile.') })
    }
  }
}
