import { t } from '@/lib/t'
import { serviceBookingTotal } from '@/lib/service-booking'
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useRefreshAll } from '@/hooks/use-api'
import { BookingFields, useBookingForm } from '@/components/booking-fields'
import { usePhoneGate } from '@/components/phone-gate'
import { useAuth } from '@/lib/auth'
import { loginHref } from '@/components/require-auth'
import { api } from '@/services/api'
import type { ServiceProviderDTO } from '@/types'
import { celebrate } from '@/lib/done'
import { BusyIcon } from '@/components/done'

export function BookServiceModal({
  open,
  onClose,
  onBooked,
  provider,
  packageIds,
}: {
  open: boolean
  onClose: () => void
  onBooked?: () => void
  provider: ServiceProviderDTO
  packageIds: number[]
}) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const refreshAll = useRefreshAll()
  const { ensurePhone, phoneGate } = usePhoneGate()
  const form = useBookingForm('service')
  const [submitting, setSubmitting] = useState(false)
  // A ref flips at once on the first tap, so a second tap cannot start a second request.
  const submitLockRef = useRef(false)
  const selected = provider.packages.filter((item) => packageIds.includes(item.id))
  const feePercent = provider.serviceFeePercent ?? 10
  const price = serviceBookingTotal(selected.reduce((sum, item) => sum + item.rate, 0), feePercent)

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
      const job = await api.jobs.createFromService({
        providerId: provider.id,
        packageIds: selected.map((item) => item.id),
        ...form.request(),
      })
      await form.keepPlace()
      await celebrate(t('Your booking is sent!'), {
        description: t('{0} has to accept it first. We will tell you when they reply.', provider.name),
        action: { label: t('View my booking'), onPress: () => navigate(`/jobs/${job.id}`) },
      })
      onClose()
      onBooked?.()
      void refreshAll().catch(() => {})
    } catch (error) {
      toast.error(t('Could not book service'), {
        description: error instanceof Error ? error.message : t('Please review your details and try again.'),
      })
    } finally {
      submitLockRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <>
      <BottomSheetModal isOpen={open} onClose={onClose} title={t('Book a service')}>
        {user ? (
          <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4">
              <section className="rounded-2xl bg-secondary p-3" aria-label={t('Booking summary')}>
                <h3 className="font-bold">{provider.name}</h3>
                <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                  {selected.map((item) => (
                    <li key={item.id} className="flex justify-between gap-2">
                      <span>{item.name}</span><span>₱{item.rate.toFixed(2)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 flex justify-between border-t border-border pt-2 text-xs text-muted-foreground">
                  <span>{t('Service fee ({0}%)', feePercent)}</span><span>₱{price.fee.toFixed(2)}</span>
                </p>
                <p className="mt-1 flex justify-between font-extrabold">
                  <span>{t('You pay the provider')}</span><span>₱{price.total.toFixed(2)}</span>
                </p>
              </section>
              <BookingFields form={form} disabled={submitting} />
              <p className="text-xs text-muted-foreground">{t('This direct request is visible only to you, your selected service provider, and admins. Booking is free. The provider pays the system fee when the job is completed.')}</p>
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
            <p className="text-sm text-muted-foreground">{t('Log in to request this service.')}</p>
            <Link to={loginHref(`/services/${provider.id}`)} className={cn(buttonVariants({ variant: 'pill', size: null }), 'w-full')}>{t('Log in to continue')}</Link>
          </div>
        )}
      </BottomSheetModal>
      {phoneGate}
    </>
  )
}
