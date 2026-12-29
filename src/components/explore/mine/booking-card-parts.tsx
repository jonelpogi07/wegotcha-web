import { t } from '@/lib/t'
import { useState } from 'react'
import { Link } from 'react-router'
import { MapPin, Phone } from 'lucide-react'
import { NegotiableBadge } from '@/components/badges'
import { GigCover } from '@/components/gig-media'
import { DirectionsSheet } from '@/components/location/work-directions'
import { Button, buttonVariants } from '@/components/ui/button'
import { UserAvatar } from '@/components/user-avatar'
import { listCover, listTitle } from '@/lib/card-color'
import { formatPay, formatSchedule, toE164 } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { JobPostDTO } from '@/types'

// An urgent job can be days old here, so it does not say "today".
/** The part people remember a gig or booking by: its picture, the other person, the price, the time and the place. */
export function BookingSummary({ job, label, person, place, negotiable }: {
  job: JobPostDTO
  /** How the person is connected to it, such as "You booked". */
  label: string
  person: { id: number; fullName: string; avatarUrl: string | null } | null | undefined
  place: string
  negotiable: boolean
}) {
  const cover = listCover(job)
  const title = listTitle(job)
  return (
    <>
      <Link to={`/jobs/${job.id}`} className="block outline-none hover:text-[var(--accent-ink)] focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50">
        <GigCover job={job} cover={cover} title={title} low />
        {cover.kind === 'color' ? null : <h3 className="px-4 pt-3 text-lg leading-snug font-bold [overflow-wrap:anywhere]">{title}</h3>}
      </Link>
      <div className={cn('flex flex-col gap-2 px-4 pb-3.5', cover.kind === 'color' ? 'pt-3' : 'pt-2')}>
        {person ? (
          <div className="flex items-center gap-2.5">
            <UserAvatar user={person} className="size-10" />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="truncate text-[15px] leading-tight font-bold">{person.fullName}</p>
            </div>
          </div>
        ) : null}
        <div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
            <span className="text-xl leading-tight font-extrabold tracking-tight text-success-ink">{formatPay(job.amount, job.compensationType)}</span>
            {negotiable ? <NegotiableBadge /> : null}
            {job.timing ? <span className="text-sm font-semibold">{job.timing === 'URGENT' ? t('Urgent') : formatSchedule(job)}</span> : null}
          </div>
          <p className="mt-0.5 flex items-center gap-1 text-[13px] text-muted-foreground">
            <MapPin className="size-3 shrink-0" aria-hidden="true" />
            {place}
          </p>
        </div>
      </div>
    </>
  )
}

/** Call, Message and Directions in one row. Each shows only when it can be used. */
export function ContactRow({ name, phone, chatId, to }: { name: string; phone?: string | null; chatId?: number | null; to?: { lat: number; lng: number } | null }) {
  const [mapsOpen, setMapsOpen] = useState(false)
  if (!phone && chatId == null && !to) return null
  const pill = cn(buttonVariants({ variant: 'pillSoft', size: null }), 'flex-1 gap-1.5 px-2')
  return (
    <div className="flex flex-wrap gap-2 border-t border-border px-4 py-3">
      {phone ? (
        <a href={`tel:${toE164(phone)}`} aria-label={`${t('Call')} ${name}`} className={pill}>
          <Phone aria-hidden="true" />
          {t('Call')}
        </a>
      ) : null}
      {chatId != null ? <Link to={`/messages/${chatId}`} aria-label={`${t('Message')} ${name}`} className={pill}>{t('Message')}</Link> : null}
      {to ? (
        <>
          <Button variant="pillSoft" size={null} className={pill} aria-label={`${t('Directions')} ${name}`} onClick={() => setMapsOpen(true)}>{t('Directions')}</Button>
          <DirectionsSheet to={to} open={mapsOpen} onClose={() => setMapsOpen(false)} />
        </>
      ) : null}
    </div>
  )
}
