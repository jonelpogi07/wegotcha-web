import { parseManilaDateTime } from './date-time.ts'
import { t } from './t.ts'
import type { ApplicationDTO, ApplicationStatus, JobPostDTO, MerchantDTO } from '@/types'

/** A client booked one provider's package: no applicant pool, and accepting it hires the provider. */
export function isServiceBooking(job: Pick<JobPostDTO, 'sourceType' | 'targetProviderId'>): boolean {
  return job.sourceType === 'SERVICE' && job.targetProviderId != null
}

/** Set only when the booked provider or gigster declined. */
export function declinedLine(job: JobPostDTO): string | null {
  if (!job.declinedAt) return null
  return isServiceBooking(job) ? t('The provider declined.') : t('The gigster declined.')
}

/** A client booked one named provider or gigster, so nobody else can answer it. */
export function isDirectBooking(job: Pick<JobPostDTO, 'sourceType' | 'targetProviderId' | 'targetGigsterId'>): boolean {
  return isServiceBooking(job) || job.targetGigsterId != null
}

/** Where a direct booking stands, as the client or the booked person reads it. */
export function bookingLine(job: JobPostDTO, booked: boolean): string {
  if (job.status === 'CANCELLED') return job.declinedAt ? t('Declined') : t('Cancelled')
  if (job.status === 'COMPLETED') return t('Completed')
  if (job.status === 'IN_PROGRESS') return t('Accepted')
  return booked ? t('Waiting for your answer') : t('Waiting for the {0} to accept', isServiceBooking(job) ? t('provider') : t('gigster'))
}

/** An application still open on a cancelled gig is over too. */
export function shownStatus(status: ApplicationStatus, jobStatus: string | undefined): ApplicationStatus {
  return jobStatus === 'CANCELLED' && status !== 'ACCEPTED' && status !== 'REJECTED' ? 'CANCELLED' : status
}

/** Someone else was hired. The server keeps the application's own status, so the screens work it out. */
export function notChosen(app: Pick<ApplicationDTO, 'id' | 'status'>, job: Pick<JobPostDTO, 'status' | 'acceptedApplicationId'> | null | undefined): boolean {
  return job != null && job.status !== 'OPEN' && job.acceptedApplicationId != null && job.acceptedApplicationId !== app.id
    && app.status !== 'REJECTED' && app.status !== 'CANCELLED'
}

/** Hours typed by hand, as the server accepts them; null when it is not a number from 0.5 to 500. */
export function parseHours(text: string): number | null {
  const hours = Number(text.trim().replace(',', '.'))
  return text.trim() !== '' && hours >= 0.5 && hours <= 500 ? hours : null
}

/** Under every report button. */
export function reportNote(): string {
  return t('An admin checks the report. The other person has 24 hours to answer it.')
}

/** A no-show can be reported only after the start time. Same rule as the server. */
export function canReportNow(job: Pick<JobPostDTO, 'scheduledAt'>, now = Date.now()): boolean {
  const start = parseManilaDateTime(job.scheduledAt)
  return !start || now >= start.getTime()
}

/** GigCoins the hired gigster pays when the gig completes. Same rule as the server. */
export function gigFee(price: number, percent = 10): number {
  return price > 0 ? Math.ceil(price * percent / 100) : 0
}

/** Store deliveries and service bookings charge their own fees, so the worker needs no balance to be hired. Same rule as the server. */
export function needsHiringFee(job: Pick<JobPostDTO, 'sourceType'>): boolean {
  return job.sourceType !== 'MERCHANT' && job.sourceType !== 'SERVICE'
}

/** What cancelling costs, shown before the client confirms. Same rule as the server's refund. */
export function cancelGigNote(job: JobPostDTO): string {
  return isServiceBooking(job)
    ? t('Booking is free, so there is nothing to refund.')
    : t('Posting and screening are free, so there is nothing to refund.')
}

/** Service fee (rounded up to a whole peso) and what the client pays in all. */
export function serviceBookingTotal(rate: number, feePercent: number | null | undefined): { fee: number; total: number } {
  const fee = rate > 0 ? Math.ceil((rate * (feePercent ?? 10)) / 100) : 0
  return { fee, total: rate + fee }
}

/** Why a store cannot take an order now, or null when it can. */
export function storeClosedReason(store: Pick<MerchantDTO, 'acceptingOrders' | 'canReceivePayment' | 'isOpen' | 'open24Hours' | 'openTime'>): string | null {
  if (store.acceptingOrders) return null
  if (store.canReceivePayment === false) return t('This store is not taking orders yet.')
  if (!store.isOpen || store.open24Hours) return t('This store is paused by the owner right now.')
  return t('This store is closed. It opens at {0}.', store.openTime)
}

/** Hired, but the client's code was not used yet: nobody proved they met. */
export function awaitingArrival(job: Pick<JobPostDTO, 'status' | 'arrivedAt'>): boolean {
  return job.status === 'IN_PROGRESS' && !job.arrivedAt
}
