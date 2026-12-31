import { t } from '@/lib/t'
import { useState } from 'react'
import { Link } from 'react-router'
import { MapPin, Phone } from 'lucide-react'
import { NegotiableBadge } from '@/components/badges'
import { Cover } from '@/components/gig-media'
import { DirectionsSheet, type Trip } from '@/components/location/work-directions'
import { Button, buttonVariants } from '@/components/ui/button'
import { UserAvatar } from '@/components/user-avatar'
import { listCover, listTitle, type GigCoverContent } from '@/lib/card-color'
import { formatPay, formatSchedule, toE164 } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { JobPostDTO } from '@/types'

type Person = { id: number; fullName: string; avatarUrl: string | null } | null | undefined

/** A gig or a booking of a service. */
export function BookingSummary({ job, label, person, place, negotiable }: { job: JobPostDTO; label: string; person: Person; place: string; negotiable: boolean }) {
  return (
    <SummaryCard
      href={`/jobs/${job.id}`}
      cover={listCover(job)}
      title={listTitle(job)}
      label={label}
      person={person}
      price={formatPay(job.amount, job.compensationType)}
      negotiable={negotiable}
      // An urgent job can be days old here, so it does not say "today".
      when={!job.timing ? null : job.timing === 'URGENT' ? t('Urgent') : formatSchedule(job)}
      place={place}
    />
  )
}

/** The part people remember a booking by: its picture, the other person, the price, the time and the place. */
export function SummaryCard({ href, cover, title, hideTitle, label, person, other, price, wasPrice, negotiable, when, place, detail }: {
  /** Left out when there is no page to open. */
  href?: string
  cover: GigCoverContent
  title: string
  /** The rows under the picture already say it, such as the store on a delivery. */
  hideTitle?: boolean
  /** How the person is connected to it, such as "You booked". */
  label: string
  person: Person
  /** A second person, such as the client next to the store. */
  other?: { label: string; person: Person }
  price: string
  /** The price before a counter offer, crossed out. */
  wasPrice?: string | null
  negotiable: boolean
  when: string | null
  place: string
  detail?: string
}) {
  const top = (
    <>
      <Cover cover={cover} title={title} low />
      {cover.kind === 'color' || hideTitle ? null : <h3 className="px-4 pt-3 text-lg leading-snug font-bold [overflow-wrap:anywhere]">{title}</h3>}
    </>
  )
  return (
    <>
      {href ? <Link to={href} className="block outline-none hover:text-[var(--accent-ink)] focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50">
        {top}
      </Link> : top}
      <div className={cn('flex flex-col gap-2 px-4 pb-3.5', cover.kind === 'color' || hideTitle ? 'pt-3' : 'pt-2')}>
        <PersonRow label={label} person={person} />
        {other ? <PersonRow {...other} /> : null}
        <div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
            <span className="text-xl leading-tight font-extrabold tracking-tight text-success-ink">{price}</span>
            {wasPrice ? <span className="text-[13px] text-muted-foreground line-through">{wasPrice}</span> : null}
            {negotiable ? <NegotiableBadge /> : null}
            {when ? <span className="text-sm font-semibold">{when}</span> : null}
          </div>
          <p className="mt-0.5 flex items-center gap-1 text-[13px] text-muted-foreground">
            <MapPin className="size-3 shrink-0" aria-hidden="true" />
            {place}
          </p>
          {detail ? <p className="mt-0.5 text-[13px] text-muted-foreground">{detail}</p> : null}
        </div>
      </div>
    </>
  )
}

function PersonRow({ label, person }: { label: string; person: Person }) {
  if (!person) return null
  return (
    <div className="flex items-center gap-2.5">
      <UserAvatar user={person} className="size-10" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="truncate text-[15px] leading-tight font-bold">{person.fullName}</p>
      </div>
    </div>
  )
}

/** Call, Message and Directions in one row. Each shows only when it can be used. */
export function ContactRow({ name, phone, chatId, riderChatId, to, toName = name, trip }: { name: string; phone?: string | null; chatId?: number | null; /** A store also talks to the rider. */ riderChatId?: number | null; to?: { lat: number; lng: number } | null; toName?: string; trip?: Trip }) {
  const [mapsOpen, setMapsOpen] = useState(false)
  if (!phone && chatId == null && riderChatId == null && !to) return null
  const pill = cn(buttonVariants({ variant: 'pillSoft', size: null }), 'flex-1 gap-1.5 px-2')
  return (
    <div className="flex flex-wrap gap-2 border-t border-border px-4 py-3">
      {phone ? (
        <a href={`tel:${toE164(phone)}`} aria-label={`${t('Call')} ${name}`} className={pill}>
          <Phone aria-hidden="true" />
          {t('Call')}
        </a>
      ) : null}
      {chatId != null ? <Link to={`/messages/${chatId}`} aria-label={`${t('Message')} ${name}`} className={pill}>{riderChatId != null ? t('Message client') : t('Message')}</Link> : null}
      {riderChatId != null ? <Link to={`/messages/${riderChatId}`} className={pill}>{t('Message rider')}</Link> : null}
      {to ? (
        <>
          <Button variant="pillSoft" size={null} className={pill} aria-label={`${t('Directions')} ${toName}`} onClick={() => setMapsOpen(true)}>{t('Directions')}</Button>
          <DirectionsSheet to={to} trip={trip} open={mapsOpen} onClose={() => setMapsOpen(false)} />
        </>
      ) : null}
    </div>
  )
}
