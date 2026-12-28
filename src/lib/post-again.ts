import type { JobPostDTO } from '@/types'

/** A closed regular gig can be posted again; bookings and direct services are booked again from their own page. */
export function canPostAgain(job: Pick<JobPostDTO, 'status' | 'sourceType' | 'visibility' | 'targetGigsterId' | 'targetProviderId'>): boolean {
  return (
    (job.status === 'COMPLETED' || job.status === 'CANCELLED') &&
    (job.sourceType ?? 'STANDARD') === 'STANDARD' &&
    job.visibility !== 'DIRECT' &&
    !job.targetGigsterId &&
    !job.targetProviderId
  )
}

/** The server needs details; the title says it when the poster left them blank. */
export const gigDescription = (title: string, details: string) => details.trim() || title.trim()

/** Everything of an old gig a new one can reuse. The old date is left out on purpose: a new one must be picked. */
export function postAgainFields(job: JobPostDTO) {
  return {
    title: job.title,
    description: job.description.trim() === job.title.trim() ? '' : job.description,
    category: job.category === 'ERRANDS_DELIVERY' ? null : job.category,
    compensationType: job.compensationType,
    amount: String(Math.floor(job.amount)),
    paymentMethods: job.paymentMethods,
    landmark: job.landmark ?? '',
    timing: job.timing,
    duration: job.estimatedDuration ?? '',
    images: job.images ?? [],
    cardColor: job.cardColor ?? null,
    cardDesign: job.cardDesign ?? null,
    isNegotiable: job.isNegotiable ?? false,
    venue: job.location ?? null,
  }
}
