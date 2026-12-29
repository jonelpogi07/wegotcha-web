import { buttonVariants } from '@/components/ui/button'
import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal'
import { navigationUrls } from '@/lib/navigate-links'
import { t } from '@/lib/t'
import { cn } from '@/lib/utils'
import type { JobPostDTO, StayBookingDTO } from '@/types'

/** For the hired gigster or provider while the work is on: open the place in a maps app. */
export function WorkDirections({ job }: { job: JobPostDTO }) {
  if (job.status !== 'IN_PROGRESS') return null
  return <Directions to={job.location} noPin={t('This gig has no pin on the map. Ask the client in chat where to go.')} />
}

/** For the guest while the stay is on and has no pin; with one, the card has a Directions button. */
export function StayNoPin({ stay }: { stay: StayBookingDTO }) {
  if (!stayHasNoPin(stay)) return null
  return <Directions to={null} noPin={t('This stay has no pin on the map. Ask the host in chat where to go.')} />
}

export const stayHasNoPin = (stay: StayBookingDTO) => (stay.status === 'CONFIRMED' || stay.status === 'CHECKED_IN') && stay.property.location === null

function Directions({ to, noPin }: { to: { lat: number; lng: number } | null | undefined; noPin: string }) {
  if (!to) {
    return <p className="rounded-xl bg-secondary px-3 py-2 text-xs text-muted-foreground">{noPin}</p>
  }
  return (
    <div className="flex flex-col gap-1">
      <p className="text-xs font-semibold text-muted-foreground">{t('Get directions')}</p>
      <MapLinks to={to} />
    </div>
  )
}

/** The same choice in a pop-up, for a card with one Directions button. */
export function DirectionsSheet({ to, open, onClose }: { to: { lat: number; lng: number }; open: boolean; onClose: () => void }) {
  return (
    <BottomSheetModal isOpen={open} onClose={onClose} title={t('Get directions')}>
      <div className="p-4"><MapLinks to={to} /></div>
    </BottomSheetModal>
  )
}

function MapLinks({ to }: { to: { lat: number; lng: number } }) {
  const nav = navigationUrls(to)
  const link = cn(buttonVariants({ variant: 'outline' }), 'h-11 font-bold')
  return (
    <div className="grid grid-cols-2 gap-2">
      <a href={nav.googleMaps} target="_blank" rel="noreferrer" className={link}>{t('Google Maps')}</a>
      <a href={nav.waze} target="_blank" rel="noreferrer" className={link}>{t('Waze')}</a>
    </div>
  )
}
