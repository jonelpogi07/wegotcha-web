import type { ApplicationStatus, JobPostDTO, MerchantDTO } from '@/types'

/** A client booked one provider's package: no applicant pool, and accepting it hires the provider. */
export function isServiceBooking(job: Pick<JobPostDTO, 'sourceType' | 'targetProviderId'>): boolean {
  return job.sourceType === 'SERVICE' && job.targetProviderId != null
}

/** Set only when the booked provider or gigster declined. */
export function declinedLine(job: JobPostDTO): string | null {
  if (!job.declinedAt) return null
  return isServiceBooking(job) ? 'The provider declined.' : 'The gigster declined.'
}

/** A client booked one named provider or gigster, so nobody else can answer it. */
export function isDirectBooking(job: Pick<JobPostDTO, 'sourceType' | 'targetProviderId' | 'targetGigsterId'>): boolean {
  return isServiceBooking(job) || job.targetGigsterId != null
}

/** Where a direct booking stands, as the client or the booked person reads it. */
export function bookingLine(job: JobPostDTO, booked: boolean): string {
  if (job.status === 'CANCELLED') return job.declinedAt ? 'Declined' : 'Cancelled'
  if (job.status === 'COMPLETED') return 'Completed'
  if (job.status === 'IN_PROGRESS') return 'Accepted'
  return booked ? 'Waiting for your answer' : `Waiting for the ${isServiceBooking(job) ? 'provider' : 'gigster'} to accept`
}

/** An application still open on a cancelled gig is over too. */
export function shownStatus(status: ApplicationStatus, jobStatus: string | undefined): ApplicationStatus {
  return jobStatus === 'CANCELLED' && status !== 'ACCEPTED' && status !== 'REJECTED' ? 'CANCELLED' : status
}

/** What the client gets back when a no-show is confirmed. Same rule as the server's refund. */
export function noShowRefundNote(job: JobPostDTO): string {
  const start = 'Reporting starts a 24-hour appeal window.'
  if (isServiceBooking(job)) return `${start} Booking is free, so there is nothing to refund.`
  const refund = job.screeningFeePaid ?? 1
  if (refund === 0) return `${start} Posting this gig was free, so there is nothing to refund.`
  return `${start} If the no-show is confirmed, ${refund} GigCoin${refund === 1 ? '' : 's'} will be refunded to your balance.`
}

/** Store deliveries and service bookings charge their own fees, so the worker needs no balance to be hired. Same rule as the server. */
export function needsHiringFee(job: Pick<JobPostDTO, 'sourceType'>): boolean {
  return job.sourceType !== 'MERCHANT' && job.sourceType !== 'SERVICE'
}

/** What cancelling costs, shown before the client confirms. Same rule as the server's refund. */
export function cancelGigNote(job: JobPostDTO): string {
  return isServiceBooking(job)
    ? 'Booking is free, so there is nothing to refund.'
    : 'Posting and screening are free, so there is nothing to refund.'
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

/** Hired, but the client's code was not used yet: nobody proved they met. */
export function awaitingArrival(job: Pick<JobPostDTO, 'status' | 'arrivedAt'>): boolean {
  return job.status === 'IN_PROGRESS' && !job.arrivedAt
}
