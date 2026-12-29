import type { JobTiming } from '@/types'

/** The Urgent button is on when urgent is the only schedule chosen. It is the same filter as Schedule in Filters. */
export function urgentOnly(timing: JobTiming[] | undefined): boolean {
  return timing?.length === 1 && timing[0] === 'URGENT'
}

export function toggleUrgent(timing: JobTiming[] | undefined): JobTiming[] | undefined {
  return urgentOnly(timing) ? undefined : ['URGENT']
}
