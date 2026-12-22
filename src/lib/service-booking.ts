import type { JobPostDTO, MerchantDTO } from '@/types'

/** A client booked one provider's package: no applicant pool, and accepting it hires the provider. */
export function isServiceBooking(job: Pick<JobPostDTO, 'sourceType' | 'targetProviderId'>): boolean {
  return job.sourceType === 'SERVICE' && job.targetProviderId != null
}

/** What cancelling costs, shown before the client confirms. Same rule as the server's refund. */
export function cancelGigNote(job: JobPostDTO): string {
  if (!isServiceBooking(job)) return 'Posting and screening are free, so there is nothing to refund.'
  return job.status === 'OPEN'
    ? 'You get your GigCoins back, because the provider has not accepted yet.'
    : 'The provider already accepted, so your GigCoins are not returned.'
}

/** Service fee (rounded up to a whole peso) and what the client pays in all. */
export function serviceBookingTotal(rate: number, feePercent: number | null | undefined): { fee: number; total: number } {
  const fee = rate > 0 ? Math.ceil((rate * (feePercent ?? 10)) / 100) : 0
  return { fee, total: rate + fee }
}

/** Why a store cannot take an order now, or null when it can. */
export function storeClosedReason(store: Pick<MerchantDTO, 'acceptingOrders' | 'canReceivePayment' | 'isOpen' | 'open24Hours' | 'openTime'>): string | null {
  if (store.acceptingOrders) return null
  if (store.canReceivePayment === false) return 'This store is not taking orders yet.'
  if (!store.isOpen || store.open24Hours) return 'This store is paused by the owner right now.'
  return `This store is closed. It opens at ${store.openTime}.`
}
