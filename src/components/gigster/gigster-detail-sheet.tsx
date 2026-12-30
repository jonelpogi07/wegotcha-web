import { t } from '@/lib/t'
import { useEffect, useRef, useState } from 'react'
import { UserPlus } from 'lucide-react'
import { Link } from 'react-router'
import { loginHref } from '@/components/require-auth'
import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal'
import { Button, buttonVariants } from '@/components/ui/button'
import { PhotoLightbox, type LightboxItem } from '@/components/photo-lightbox'
import { PhotoPager } from '@/components/photo-pager'
import { SaveButton, ShareButton } from '@/components/listing-actions'
import { UserAvatar } from '@/components/user-avatar'
import { BookGigsterModal } from '@/components/gigster/book-gigster-modal'
import { ListingReviews } from '@/components/listing-reviews'
import { VerifiedBadge } from '@/components/badges'
import { cn } from '@/lib/utils'
import type { JobCategory, NearbyGigsterDTO } from '@/types'
import { activeLabel, CATEGORY_LABELS, formatPeso, livesIn, RATE_TYPE_VIEW_LABELS, WEEKDAYS } from '@/lib/format'
import { toast } from 'sonner'
import { api } from '@/services/api'
import { useSWRConfig } from 'swr'
import { ReportTargetSheet } from '@/components/report-target-sheet'
import { done } from '@/lib/done'
import { BusyIcon } from '@/components/done'

export function GigsterDetailSheet({
  gigster,
  startAt,
  onClose,
  onInvite,
  preview = false,
  page = false,
}: {
  gigster: NearbyGigsterDTO
  /** The service whose photo was tapped: the profile scrolls to it. */
  startAt?: number
  onClose: () => void
  /** Missing for guests: they get a login link instead. */
  onInvite?: (gigster: NearbyGigsterDTO) => void
  /** My own card: looks the same, but nobody can be booked or invited from it. */
  preview?: boolean
  /** Opened by its own link: the same profile without the sheet around it. */
  page?: boolean
}) {
  const [bookingId, setBookingId] = useState<number | null>(null)
  const [lightbox, setLightbox] = useState<{ items: LightboxItem[]; index: number } | null>(null)
  const [reporting, setReporting] = useState(false)
  const { mutate } = useSWRConfig()
  const startRef = useRef<HTMLLIElement>(null)
  useEffect(() => {
    // Instant: the sheet is still sliding up, and both at once flicker.
    startRef.current?.scrollIntoView({ behavior: 'instant', block: 'start' })
  }, [])
  const [blocking, setBlocking] = useState(false)
  const services = (gigster.services ?? []).filter((service) => service.isActive)
  const meta = [
    gigster.barangay ? livesIn(gigster) : null,
    gigster.rateType ? RATE_TYPE_VIEW_LABELS[gigster.rateType] : null,
    gigster.isNegotiable ? t('Negotiable') : null,
    gigster.availableDays?.length
      ? gigster.availableDays.length >= WEEKDAYS.length ? t('Anytime') : gigster.availableDays.join(', ')
      : null,
  ].filter(Boolean).join(' · ')
  const stat = (value: string, label: string) => (
    <div className="min-w-0 flex-1 text-center">
      <p className="text-lg font-extrabold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  )

  const active = activeLabel(gigster.activeMinutesAgo)
  const body = (
        <div className={cn('space-y-4 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]', !page && 'min-h-0 flex-1 overflow-y-auto overscroll-contain')}>
          <section className="space-y-3">
            <div className="flex items-center gap-3">
              <UserAvatar user={gigster} className="size-24 text-2xl" ago={false} />
              <div className="flex min-w-0 flex-1">
                {gigster.ratingCount > 0
                  ? stat(`★ ${gigster.ratingAverage.toFixed(1)}`, gigster.ratingCount === 1 ? t('1 review') : t('{0} reviews', gigster.ratingCount))
                  : stat(t('New'), t('No reviews yet'))}
                {stat(String(gigster.completedGigs), gigster.completedGigs === 1 ? t('gig done') : t('gigs done'))}
                {stat(String(services.length), services.length === 1 ? t('service') : t('services'))}
              </div>
            </div>
            <div className="space-y-1">
              {gigster.idVerified || gigster.phoneVerified ? <VerifiedBadge kind={gigster.idVerified ? 'id' : 'phone'} /> : null}
              {gigster.bio ? <p className="text-sm leading-relaxed">{gigster.bio}</p> : null}
              {meta ? <p className="text-xs text-muted-foreground">{meta}</p> : null}
              {active ? <p className="text-xs font-semibold text-success-ink">{active}</p> : null}
            </div>
            {onInvite ? (
              <Button variant="pillSoft" size={null} className="w-full gap-1.5" disabled={preview} onClick={() => onInvite(gigster)}>
                <UserPlus aria-hidden="true" />
                {t('Invite to Gig')}
              </Button>
            ) : (
              <Link to={loginHref(`/gigsters/${gigster.id}`)} className={cn(buttonVariants({ variant: 'pillSoft', size: null }), 'w-full gap-1.5')}>
                <UserPlus aria-hidden="true" />
                {t('Log in to Invite')}
              </Link>
            )}
          </section>

          {services.length ? (
            <section className="space-y-3">
              <h3 className="text-base font-extrabold">{t('Services')}</h3>
              <ul className="flex flex-col gap-3">
                {services.map((service) => {
                  const photos = [service.image, ...(service.photos ?? [])].filter((src): src is string => Boolean(src))
                  return (
                    <li key={service.id} ref={service.id === startAt ? startRef : undefined} className="scroll-mt-3 overflow-hidden rounded-2xl border border-border">
                      {photos.length ? (
                        <PhotoPager
                          items={photos.map((src) => ({ src }))}
                          label={service.name}
                          photoLabel={(n) => `${service.name}, ${t('Photo')} ${n}`}
                          onOpen={(index) => setLightbox({ items: photos.map((src, i) => ({ src, name: `${service.name} ${i + 1}`, isImage: true })), index })}
                        />
                      ) : null}
                      <div className="space-y-1 p-3.5">
                        <p className="flex items-start justify-between gap-2 text-base font-bold">
                          <span className="min-w-0 break-words">{service.name}</span>
                          <span className="shrink-0 font-extrabold">{formatPeso(service.rate)}</span>
                        </p>
                        {service.description ? <p className="text-sm text-muted-foreground">{service.description}</p> : null}
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-muted-foreground">
                            {[service.estimatedDuration, service.skill ? CATEGORY_LABELS[service.skill] : null].filter(Boolean).join(' · ')}
                          </span>
                          <Button variant="pill" size={null} disabled={preview} aria-label={`${t('Book')} ${service.name}`} onClick={() => setBookingId(service.id)}>
                            {t('Book')}
                          </Button>
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          ) : (
            <div className="space-y-2">
              <h3 className="text-base font-extrabold">{t('Services')}</h3>
              {gigster.skills.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {gigster.skills.map((skill) => (
                    <span key={skill} className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold">
                      {CATEGORY_LABELS[skill as JobCategory] ?? skill}
                    </span>
                  ))}
                </div>
              ) : null}
              <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                {t('No priced services yet. Invite this gigster to one of your gigs instead.')}
              </p>
            </div>
          )}
          {gigster.ratingCount > 0 ? <ListingReviews kind="gigsters" id={gigster.id} /> : null}
          {onInvite && !preview ? (
            <div className="flex gap-2">
              <Button variant="destructive" className="h-11 flex-1" onClick={() => setReporting(true)}>
                {t('Report user')}
              </Button>
              <Button
                variant="destructive"
                className="h-11 flex-1"
                disabled={blocking}
                onClick={async () => {
                  setBlocking(true)
                  try {
                    await api.blocks.block(gigster.id)
                    await done(t('You blocked {0}', gigster.fullName), { gone: true })
                    // Refetch the gigster lists so the blocked person disappears now, not on the next visit.
                    void mutate((key) => Array.isArray(key) && key[0] === '/jobs/search-nearby-gigsters')
                    onClose()
                  } catch (e) {
                    toast.error(t('Could not block this user'), {
                      description: e instanceof Error ? e.message : undefined,
                    })
                  } finally {
                    setBlocking(false)
                  }
                }}
              >
                {blocking ? <BusyIcon /> : null}
                {t('Block user')}
              </Button>
            </div>
          ) : null}
        </div>
  )

  return (
    <>
      {page ? body : <BottomSheetModal isOpen onClose={onClose} title={gigster.fullName} action={preview ? null : <><SaveButton kind="GIGSTER" id={gigster.id} name={gigster.fullName} ownerId={gigster.id} /><ShareButton path={`/gigsters/${gigster.id}`} name={gigster.fullName} /></>}>{body}</BottomSheetModal>}
      <ReportTargetSheet
        open={reporting}
        onClose={() => setReporting(false)}
        target={{ type: 'USER_REPORT', targetUserId: gigster.id, title: gigster.fullName }}
      />
      <PhotoLightbox
        immersive
        items={lightbox?.items ?? []}
        index={lightbox?.index ?? null}
        onClose={() => setLightbox(null)}
        onIndexChange={(index) => setLightbox((current) => current && { ...current, index })}
      />
      {bookingId != null ? <BookGigsterModal open onClose={() => setBookingId(null)} gigster={gigster} serviceIds={[bookingId]} /> : null}
    </>
  )
}
