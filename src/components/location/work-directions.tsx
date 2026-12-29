import { buttonVariants } from '@/components/ui/button'
import { navigationUrls } from '@/lib/navigate-links'
import { t } from '@/lib/t'
import { cn } from '@/lib/utils'
import type { JobPostDTO, StayBookingDTO } from '@/types'

/** For the hired gigster or provider while the work is on: open the place in a maps app. */
export function WorkDirections({ job }: { job: JobPostDTO }) {
  if (job.status !== 'IN_PROGRESS') return null
  return <Directions to={job.location} noPin={t('This gig has no pin on the map. Ask the client in chat where to go.')} />
}

/** For the guest while the stay is confirmed or checked in: the way to the property. */
export function StayDirections({ stay }: { stay: StayBookingDTO }) {
  if ((stay.status !== 'CONFIRMED' && stay.status !== 'CHECKED_IN') || stay.property.location === undefined) return null
  return <Directions to={stay.property.location} noPin={t('This stay has no pin on the map. Ask the host in chat where to go.')} />
}

function Directions({ to, noPin }: { to: { lat: number; lng: number } | null | undefined; noPin: string }) {
  if (!to) {
    return <p className="rounded-xl bg-secondary px-3 py-2 text-xs text-muted-foreground">{noPin}</p>
  }
  const nav = navigationUrls(to)
  const link = cn(buttonVariants({ variant: 'outline' }), 'h-11 font-bold')
  return (
    <div className="flex flex-col gap-1">
      <p className="text-xs font-semibold text-muted-foreground">{t('Get directions')}</p>
      <div className="grid grid-cols-2 gap-2">
        <a href={nav.googleMaps} target="_blank" rel="noreferrer" className={link}>{t('Google Maps')}</a>
        <a href={nav.waze} target="_blank" rel="noreferrer" className={link}>{t('Waze')}</a>
      </div>
    </div>
  )
}
