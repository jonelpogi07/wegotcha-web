import { t } from '@/lib/t'
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { openHomePinSheet } from '@/components/home-location-sheet'
import { useRefreshAll } from '@/hooks/use-api'
import { BookingFields, useBookingForm } from '@/components/booking-fields'
import { usePhoneGate } from '@/components/phone-gate'
import { useAuth } from '@/lib/auth'
import { loginHref } from '@/components/require-auth'
import { api } from '@/services/api'
import type { NearbyGigsterDTO } from '@/types'
import { celebrate } from '@/lib/done'
import { BusyIcon } from '@/components/done'

export function BookGigsterModal({
  open,
  onClose,
  gigster,
  serviceIds,
}: {
  open: boolean
  onClose: () => void
  gigster: NearbyGigsterDTO
  serviceIds: number[]
}) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const refreshAll = useRefreshAll()
  const { ensurePhone, phoneGate } = usePhoneGate()
  const form = useBookingForm('gigster')
  const [submitting, setSubmitting] = useState(false)
  // A ref flips at once on the first tap, so a second tap cannot start a second request.
  const submitLockRef = useRef(false)
  const selected = (gigster.services ?? []).filter((service) => serviceIds.includes(service.id))
  const total = selected.reduce((sum, service) => sum + service.rate, 0)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitLockRef.current || !user || selected.length === 0) return
    const problem = form.check()
    if (problem) {
      toast.error(problem)
      return
    }
    if (!(await ensurePhone())) return
    if (submitLockRef.current) return
    submitLockRef.current = true
    setSubmitting(true)
    try {
      const job = await api.jobs.createFromGigster({
        gigsterId: gigster.id,
        serviceIds: selected.map((service) => service.id),
        ...form.request(),
        isNegotiable: form.isNegotiable,
      })
      await form.keepPlace()
      await celebrate(t('Your booking is sent!'), {
        description: t('{0} has to accept it first. We will tell you when they reply.', gigster.fullName),
        action: { label: t('View my booking'), onPress: () => navigate(`/jobs/${job.id}`) },
      })
      onClose()
      void refreshAll().catch(() => {})
    } catch (error) {
      const message = error instanceof Error ? error.message : ''
      if (message.includes('Set your home location')) {
        onClose()
        openHomePinSheet()
        return
      }
      toast.error(t('Could not book gigster'), {
        description: message || t('Please review your details and try again.'),
      })
    } finally {
      submitLockRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <>
      <BottomSheetModal isOpen={open} onClose={onClose} title={t('Book {0}', gigster.fullName)}>
        {user ? (
          <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4">
              <section className="rounded-2xl bg-secondary p-3" aria-label={t('Booking summary')}>
                <ul className="space-y-1 text-xs text-muted-foreground">
                  {selected.map((service) => (
                    <li key={service.id} className="flex justify-between gap-2">
                      <span>{service.name}</span><span>₱{service.rate.toFixed(2)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 flex justify-between border-t border-border pt-2 font-extrabold">
                  <span>{t('Service rate')}</span><span>₱{total.toFixed(2)}</span>
                </p>
              </section>
              <BookingFields form={form} disabled={submitting} />
              <p className="text-xs text-muted-foreground">
                {t('This direct booking is visible only to you, {0}, and admins.', gigster.fullName)}
              </p>
            </div>
            <div className="shrink-0 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Button variant="pill" size={null} className="w-full gap-1.5" type="submit" disabled={submitting || selected.length === 0}>
                {submitting ? <BusyIcon /> : null}
                {t('Send direct booking request')}
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4 p-5 text-center">
            <p className="text-sm text-muted-foreground">{t('Log in to book this gigster.')}</p>
            <Link to={loginHref(`/gigsters/${gigster.id}`)} className={cn(buttonVariants({ variant: 'pill', size: null }), 'w-full')}>{t('Log in to continue')}</Link>
          </div>
        )}
      </BottomSheetModal>
      {phoneGate}
    </>
  )
}
