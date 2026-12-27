import { buttonVariants } from '@/components/ui/button'
import { navigationUrls } from '@/lib/navigate-links'
import { t } from '@/lib/t'
import { cn } from '@/lib/utils'
import type { JobPostDTO } from '@/types'

/** For the hired gigster or provider while the work is on: open the place in a maps app. */
export function WorkDirections({ job }: { job: JobPostDTO }) {
  if (job.status !== 'IN_PROGRESS') return null
  if (!job.location) {
    return <p className="rounded-xl bg-secondary px-3 py-2 text-xs text-muted-foreground">{t('This gig has no pin on the map. Ask the client in chat where to go.')}</p>
  }
  const nav = navigationUrls(job.location)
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
