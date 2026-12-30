import { t } from '@/lib/t'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button, buttonVariants } from '@/components/ui/button'
import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal'
import { PhotoLightbox, type LightboxItem } from '@/components/photo-lightbox'
import { loginHref } from '@/components/require-auth'
import { usePhoneGate } from '@/components/phone-gate'
import { useAuth } from '@/lib/auth'
import { api } from '@/services/api'
import { ApiError } from '@/services/token'
import { formatNights, formatPeso, PAYMENT_LABELS, PAYMENT_METHODS } from '@/lib/format'
import { manilaDateKey } from '@/lib/date-time'
import { downpaymentOf, REFUND_RULE } from '@/lib/stay-downpayment'
import { cn } from '@/lib/utils'
import type { PaymentMethod, PropertyDTO, RoomTypeDTO } from '@/types'
import { celebrate, justFinished } from '@/lib/done'
import { waitingStore } from '@/lib/waiting-store'

interface BookStaySheetProps {
  open: boolean
  onClose: () => void
  /** Called on 409 (rooms taken): the page revalidates availability and closes the sheet. */
  onConflict: () => void
  property: PropertyDTO
  room: RoomTypeDTO
  checkIn: string
  checkOut: string
  guests: number
}

/** Books the room, then opens the stay's chat thread. Payment happens at the property. */
export function BookStaySheet({ open, onClose, onConflict, property, room, checkIn, checkOut, guests }: BookStaySheetProps) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { ensurePhone, phoneGate } = usePhoneGate()
  const maxUnits = Math.max(1, room.freeUnits ?? 1)
  const [quantity, setQuantity] = useState(1)
  const [guestCount, setGuestCount] = useState(Math.min(Math.max(guests, 1), room.maxGuests))
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH')
  const [submitting, setSubmitting] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)

  const nights = Math.max(1, Math.round(
    (new Date(`${checkOut}T00:00:00Z`).getTime() - new Date(`${checkIn}T00:00:00Z`).getTime()) / 86_400_000,
  ))
  const total = room.pricePerNight * nights * quantity
  const feePercent = property.completionFeePercent ?? 10
  const serviceFee = total > 0 ? Math.ceil(total * feePercent / 100) : 0
  const clientTotal = total + serviceFee
  const downpaymentPercent = property.downpaymentPercent ?? 0
  const downpayment = downpaymentOf(clientTotal, downpaymentPercent)

  function changeQuantity(next: number) {
    const q = Math.min(maxUnits, Math.max(1, next))
    setQuantity(q)
    setGuestCount((g) => Math.min(g, room.maxGuests * q))
  }

  async function submit() {
    if (!user) return
    if (!(await ensurePhone())) return
    setSubmitting(true)
    try {
      const booking = await api.stays.book({
        roomTypeId: room.id,
        checkIn,
        checkOut,
        quantity,
        guests: guestCount,
        paymentMethod,
      })
      const { threadId } = booking
      justFinished(waitingStore, `stay:${booking.id}`, 'waiting')
      await celebrate(t('Your request is sent!'), {
        description: downpayment > 0 ? t('When the host accepts, you have 24 hours to send {0} by GCash.', formatPeso(downpayment)) : t('The property will confirm your stay. You pay at the property.'),
        action: threadId == null ? undefined : { label: t('Open the chat'), onPress: () => navigate(`/messages/${threadId}`) },
      })
      onClose()
    } catch (e) {
      if (e instanceof ApiError && e.status === 409 && !e.message.includes("can't take bookings")) { // the low-balance 409 has its own message
        toast.error(t('No longer available'), { description: t('Someone else took the last room. Pick another room or dates.') })
        onConflict()
      } else {
        toast.error(t('Could not book the stay'), { description: e instanceof Error && e.message ? e.message : t('Please try again.') })
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <BottomSheetModal isOpen={open} onClose={onClose} title={t('Book your stay')}>
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {room.photos.length > 0 ? (
            <ul className="flex gap-2 overflow-x-auto">
              {room.photos.map((photo, i) => (
                <li key={photo} className="h-28 w-40 shrink-0 overflow-hidden rounded-xl bg-secondary">
                  <button type="button" aria-label={t('View {0} photo {1}', room.name, i + 1)}
                    onClick={() => setLightboxIndex(i)} className="size-full cursor-zoom-in">
                    <img src={photo} alt="" loading="lazy" className="size-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <div>
            <p className="font-extrabold">{property.name}</p>
            <p className="text-xs text-muted-foreground">
              {t('{0} · {1} to {2} · {3}', room.name, checkIn, checkOut, formatNights(checkIn, checkOut))}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold">{t('Rooms')}</span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon-sm" aria-label={t('Fewer rooms')} disabled={quantity <= 1}
                onClick={() => changeQuantity(quantity - 1)}>−</Button>
              <span className="w-8 text-center text-sm font-bold">{quantity}</span>
              <Button variant="outline" size="icon-sm" aria-label={t('More rooms')} disabled={quantity >= maxUnits}
                onClick={() => changeQuantity(quantity + 1)}>+</Button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold">{t('Guests')}</span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon-sm" aria-label={t('Fewer guests')} disabled={guestCount <= 1}
                onClick={() => setGuestCount((g) => Math.max(1, g - 1))}>−</Button>
              <span className="w-8 text-center text-sm font-bold">{guestCount}</span>
              <Button variant="outline" size="icon-sm" aria-label={t('More guests')} disabled={guestCount >= room.maxGuests * quantity}
                onClick={() => setGuestCount((g) => Math.min(room.maxGuests * quantity, g + 1))}>+</Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">{t('Up to {0} guests per room.', room.maxGuests)}</p>

          <div className="space-y-1 border-t border-border pt-3 text-sm">
            <p className="flex justify-between"><span>{t('Stay total ({0} × {1} × {2})', formatPeso(room.pricePerNight), nights, quantity)}</span><span>{formatPeso(total)}</span></p>
            {serviceFee > 0 ? (
              <p className="flex justify-between"><span>{t('Service fee ({0}%)', feePercent)}</span><span>{formatPeso(serviceFee)}</span></p>
            ) : null}
            <p className="flex justify-between text-base font-extrabold"><span>{t('Total')}</span><span>{formatPeso(clientTotal)}</span></p>
          </div>
          {downpayment > 0 ? (
            <div className="space-y-1 text-sm">
              <p className="font-bold">{`1. ${t('After the host accepts')}`}</p>
              <p className="flex justify-between"><span>{t('Downpayment by GCash ({0}%)', downpaymentPercent)}</span><span>{formatPeso(downpayment)}</span></p>
            </div>
          ) : null}
          <div className="space-y-2 text-sm">
            <p className="font-bold">{downpayment > 0 ? `2. ${t('When you arrive')}` : t('When you arrive')}</p>
            <p className="flex justify-between"><span>{downpayment > 0 ? t('Pay the rest') : t('Pay the full amount')}</span><span>{formatPeso(clientTotal - downpayment)}</span></p>
            <div className="flex gap-2" role="group" aria-label={t('Payment method when you arrive')}>
              {PAYMENT_METHODS.map((method) => (
                <button
                  key={method}
                  type="button"
                  aria-pressed={paymentMethod === method}
                  onClick={() => setPaymentMethod(method)}
                  className={cn(
                    'h-9 flex-1 rounded-full border px-3 text-xs font-semibold',
                    paymentMethod === method
                      ? 'border-foreground bg-foreground text-background'
                      : 'border-border bg-card text-muted-foreground',
                  )}
                >
                  {PAYMENT_LABELS[method]}
                </button>
              ))}
            </div>
          </div>
          {checkIn === manilaDateKey(new Date()) ? <p className="text-xs text-muted-foreground">{t('For a stay today, the request closes if the host does not answer in about 2 hours. Then you can book another place.')}</p> : null}
          {downpayment > 0 ? (
            <div className="space-y-1 rounded-xl bg-secondary p-3 text-xs">
              <p className="font-semibold">{t('Do not pay yet. When the host accepts, you have 24 hours to send the downpayment.')}</p>
              <p className="text-muted-foreground">{REFUND_RULE}</p>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">{t('Pay at the property. wegotcha does not collect payment.')}</p>
          )}
        </div>

        <div className="border-t border-border p-4">
          {user ? (
            <Button variant="pill" size={null} className="w-full" disabled={submitting}
              onClick={() => void submit()}>
              {submitting ? t('Booking…') : t('Confirm booking')}
            </Button>
          ) : (
            <Link to={loginHref(`/properties/${property.id}`)} className={cn(buttonVariants({ variant: 'pill', size: null }), 'w-full')}>
              {t('Log in to book')}
            </Link>
          )}
        </div>
        <PhotoLightbox
          immersive
          items={room.photos.map<LightboxItem>((src, i) => ({ src, name: `${room.name} photo ${i + 1}`, isImage: true }))}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onIndexChange={setLightboxIndex}
        />
      </BottomSheetModal>
      {phoneGate}
    </>
  )
}
