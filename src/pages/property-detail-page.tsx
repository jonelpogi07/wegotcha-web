import { t } from '@/lib/t'
import { useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router'
import { BedDouble, MapPin, Minus, Plus, Users } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { PageHeader } from '@/components/layout/app-shell'
import { ServiceFeeNote } from '@/components/service-fee-note'
import { ListingReviews } from '@/components/listing-reviews'
import { RatingInline } from '@/components/rating'
import { VerifiedBadge } from '@/components/badges'
import { SaveButton, ShareButton } from '@/components/listing-actions'
import { DistanceLine } from '@/components/location/distance-line'
import { BookStaySheet } from '@/components/property/book-stay-sheet'
import { StayCalendar } from '@/components/property/stay-calendar'
import { useProperty } from '@/hooks/use-api'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { manilaDateKey } from '@/lib/date-time'
import { formatPeso, formatTimeOfDay, PROPERTY_TYPE_LABELS } from '@/lib/format'
import { cleanPick, rangeIsFree } from '@/lib/stay-calendar'
import { cn } from '@/lib/utils'
import type { RoomTypeDTO } from '@/types'
import { ReportListingButton } from '@/components/listing-report-button'
import { PhotoLightbox, type LightboxItem } from '@/components/photo-lightbox'
import { BrandLoader } from '@/components/brand-loader'

/** Each photo once, in order. The cover is usually also photos[0], which is what showed it twice. */
const uniquePhotos = (...lists: Array<ReadonlyArray<string | null | undefined>>) =>
  [...new Set(lists.flat().filter((url): url is string => Boolean(url)))]

/** Swipeable photo strip, one photo per view. Tapping a photo opens it in the lightbox. */
function Gallery({ photos, label, ratio, onOpen }: { photos: string[]; label: string; ratio: string; onOpen: (index: number) => void }) {
  const [active, setActive] = useState(0)
  return (
    <div className="relative">
      <ul
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onScroll={(e) => setActive(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      >
        {photos.map((photo, i) => (
          <li key={photo} className={cn('w-full shrink-0 snap-center bg-secondary', ratio)}>
            <button type="button" aria-label={t('View {0} photo {1} of {2}', label, i + 1, photos.length)}
              onClick={() => onOpen(i)} className="size-full cursor-zoom-in">
              <img src={photo} alt="" loading={i === 0 ? 'eager' : 'lazy'} className="size-full object-cover" />
            </button>
          </li>
        ))}
      </ul>
      {photos.length > 1 ? (
        <span aria-hidden="true" className="pointer-events-none absolute right-3 bottom-3 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white tabular-nums">
          {Math.min(active, photos.length - 1) + 1} / {photos.length}
        </span>
      ) : null}
    </div>
  )
}

export function PropertyDetailPage() {
  const { id } = useParams()
  const propertyId = Number(id)
  const [searchParams] = useSearchParams()
  const today = manilaDateKey(new Date()) ?? ''
  const [{ checkIn, checkOut }, setDates] = useState(() => cleanPick(searchParams.get('checkIn'), searchParams.get('checkOut'), today))
  const [roomId, setRoomId] = useState<number | null>(null)
  const [guests, setGuests] = useState(1)
  const [guestsDraft, setGuestsDraft] = useState<string | null>(null) // what's typed while editing; null = show `guests`
  const [booking, setBooking] = useState<RoomTypeDTO | null>(null)
  const [lightbox, setLightbox] = useState<{ name: string; photos: string[]; index: number } | null>(null)
  const dated = Boolean(checkIn && checkOut)
  const { data: property, error, isLoading, mutate } = useProperty(
    propertyId,
    dated ? { checkIn, checkOut } : undefined,
  )
  useDocumentTitle(property ? property.name : t('Property'))

  if (!Number.isFinite(propertyId)) {
    return <Navigate to="/explore?tab=properties" replace />
  }
  if (isLoading && !property) {
    return <div className="flex flex-1 items-center justify-center" role="status"><BrandLoader /><span className="sr-only">{t('Loading property')}</span></div>
  }
  if (error || !property) {
    return (
      <>
        <PageHeader title={t('Property not found')} action={<Link to="/explore?tab=properties" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>{t('Stays')}</Link>} />
        <p role="alert" className="m-4 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
          {error?.message ?? t('This property may have been removed.')}
        </p>
      </>
    )
  }

  const rooms = property.rooms.filter((room) => room.isActive)
  // Until the guest picks a room, show one that is free on the dates they came with.
  const calendarRoom = rooms.find((room) => room.id === roomId)
    ?? rooms.find((room) => !dated || rangeIsFree(checkIn, checkOut, new Set(room.bookedNights ?? []))) ?? rooms[0]
  const gallery = uniquePhotos([property.thumbnailImage], property.photos)
  const checkInTime = formatTimeOfDay(property.checkInTime)
  const checkOutTime = formatTimeOfDay(property.checkOutTime)

  return (
    <>
      <PageHeader
        title={property.name}
        backTo="/explore?tab=properties"
        action={
          <>
            <ShareButton path={`/properties/${property.id}`} name={property.name} />
            <SaveButton kind="PROPERTY" id={property.id} name={property.name} ownerId={property.ownerId} />
          </>
        }
      />
      <main className="flex-1 pb-28">
        {gallery.length > 0 ? (
          <Gallery photos={gallery} label={property.name} ratio="aspect-[4/3]"
            onOpen={(index) => setLightbox({ name: property.name, photos: gallery, index })} />
        ) : (
          <div className="flex h-40 items-center justify-center bg-secondary text-muted-foreground">
            <BedDouble className="size-10" aria-hidden="true" />
          </div>
        )}

        <div className="space-y-6 px-4 py-5">
          <section className="space-y-2">
            <div className="flex items-center gap-1.5">
              <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--accent-ink)]">{PROPERTY_TYPE_LABELS[property.type]}</span>
              {property.isVerified ? <VerifiedBadge kind="partner" compact /> : null}
            </div>
            <h1 className="text-2xl leading-tight font-extrabold text-balance">{property.name}</h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <RatingInline average={property.ratingAverage} count={property.ratingCount} />
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                {[property.barangay, property.city].filter(Boolean).join(', ')}
              </p>
            </div>
            <DistanceLine target={property.lat != null && property.lng != null ? { lat: property.lat, lng: property.lng } : null} />
            {property.description ? <p className="pt-1 text-sm leading-relaxed text-muted-foreground">{property.description}</p> : null}
          </section>

          <dl className="grid grid-cols-2 divide-x divide-border rounded-2xl border border-border bg-card">
            <div className="px-4 py-3">
              <dt className="text-xs text-muted-foreground">{t('Check-in from')}</dt>
              <dd className="text-sm font-bold">{checkInTime ?? t('Any time')}</dd>
            </div>
            <div className="px-4 py-3">
              <dt className="text-xs text-muted-foreground">{t('Check-out by')}</dt>
              <dd className="text-sm font-bold">{checkOutTime ?? t('Any time')}</dd>
            </div>
          </dl>
          {property.downpaymentPercent ? (
            <div className="rounded-2xl border border-border bg-card px-4 py-3">
              <p className="text-sm font-bold">{t('{0}% downpayment holds your dates', property.downpaymentPercent)}</p>
              <p className="text-xs text-muted-foreground">{t('Send it to the host by GCash after they accept. Pay the rest at the property.')}</p>
            </div>
          ) : null}

          <section aria-labelledby="your-stay" className="space-y-3">
            <h2 id="your-stay" className="text-lg font-extrabold">{t('Your stay')}</h2>
            {calendarRoom ? (
              <StayCalendar rooms={rooms} room={calendarRoom} onRoom={setRoomId} checkIn={checkIn} checkOut={checkOut} today={today}
                onChange={(pick) => { setRoomId(calendarRoom.id); setDates(pick) }} />
            ) : null}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-2">
              <span className="text-sm font-semibold">{t('Guests')}</span>
              <div className="flex items-center gap-3">
                <Button variant="outline" size="icon-sm" aria-label={t('Fewer guests')} disabled={guests <= 1}
                  onClick={() => { setGuestsDraft(null); setGuests((g) => Math.max(1, g - 1)) }}><Minus aria-hidden="true" /></Button>
                <input type="text" inputMode="numeric" aria-label={t('Number of guests')} value={guestsDraft ?? String(guests)}
                  onChange={(e) => {
                    // Let the field go empty while typing; only a real number >= 1 is committed.
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 3)
                    setGuestsDraft(digits)
                    if (Number(digits) >= 1) setGuests(Number(digits))
                  }}
                  onFocus={(e) => e.target.select()}
                  onBlur={() => setGuestsDraft(null)}
                  className="h-9 w-12 rounded-lg border border-border bg-background text-center text-sm font-bold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring" />
                <Button variant="outline" size="icon-sm" aria-label={t('More guests')}
                  onClick={() => { setGuestsDraft(null); setGuests((g) => g + 1) }}><Plus aria-hidden="true" /></Button>
              </div>
            </div>
          </section>

          <section aria-labelledby="rooms-heading" className="space-y-3">
            <div>
              <h2 id="rooms-heading" className="text-lg font-extrabold">{t('Rooms')}</h2>
              <ServiceFeeNote percent={property.completionFeePercent} />
            </div>
            {rooms.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">{t('No rooms are available right now.')}</p>
            ) : (
              <ul className="space-y-4">
                {rooms.map((room) => {
                  const soldOut = room.freeUnits != null && room.freeUnits < 1
                  const tooSmall = room.maxGuests < guests
                  const roomPhotos = uniquePhotos(room.photos)
                  return (
                    <li key={room.id} className="overflow-hidden rounded-2xl border border-border bg-card">
                      {roomPhotos.length > 0 ? (
                        <Gallery photos={roomPhotos} label={room.name} ratio="aspect-[16/10]"
                          onOpen={(index) => setLightbox({ name: room.name, photos: roomPhotos, index })} />
                      ) : null}
                      <div className="space-y-3 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="text-base leading-snug font-extrabold">{room.name}</h3>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                              <Users className="size-3.5" aria-hidden="true" />
                              {t('Up to {0} guests', room.maxGuests)}
                            </p>
                          </div>
                          <p className="shrink-0 text-right">
                            <span className="text-lg font-extrabold tabular-nums">{formatPeso(room.pricePerNight)}</span>
                            <span className="block text-[11px] text-muted-foreground">{t('per night')}</span>
                          </p>
                        </div>
                        {room.description ? <p className="line-clamp-2 text-sm text-muted-foreground">{room.description}</p> : null}
                        <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
                          <span className={cn('text-xs font-medium', soldOut ? 'text-destructive' : room.freeUnits == null ? 'text-muted-foreground' : 'text-success-ink')}>
                            {room.freeUnits == null ? t('Add dates to see availability') : soldOut ? t('Sold out') : t('{0} left', room.freeUnits)}
                          </span>
                          <Button variant="pill" size={null} disabled={!dated || soldOut || tooSmall}
                            onClick={() => setBooking(room)}>
                            {tooSmall ? t('Too many guests') : t('Book')}
                          </Button>
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
          <ListingReviews kind="properties" id={property.id} />
          <ReportListingButton kind="PROPERTY" targetId={property.id} title={property.name} />
        </div>
      </main>

      {booking ? (
        <BookStaySheet
          open
          onClose={() => setBooking(null)}
          onConflict={() => { setBooking(null); void mutate() }}
          property={property}
          room={booking}
          checkIn={checkIn}
          checkOut={checkOut}
          guests={guests}
        />
      ) : null}

      <PhotoLightbox
        immersive
        items={(lightbox?.photos ?? []).map<LightboxItem>((src, i) => ({ src, name: `${lightbox?.name} photo ${i + 1}`, isImage: true }))}
        index={lightbox?.index ?? null}
        onClose={() => setLightbox(null)}
        onIndexChange={(index) => setLightbox((current) => (current ? { ...current, index } : null))}
      />
    </>
  )
}
