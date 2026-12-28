import type { ApplicationDTO, ApplicationStatus, IdCheckDTO, JobPostDTO, UserDTO } from '@/types'

/** What the Apply button of a gig card does; `sent` shows where my application stands; null = no button. */
export type CardApply = 'apply' | 'login' | 'verify' | { sent: ApplicationStatus } | null

/** The same rules as the gig page. `apps` is undefined while my applications load. */
export function cardApply(
  job: Pick<JobPostDTO, 'id' | 'status' | 'poster'>,
  user: Pick<UserDTO, 'id' | 'role'> | null | undefined,
  apps: Pick<ApplicationDTO, 'jobId' | 'status'>[] | undefined,
  idStatus: IdCheckDTO['status'] | undefined,
): CardApply {
  if (job.status !== 'OPEN') return null
  if (!user) return 'login'
  if (user.role === 'ADMIN' || job.poster.id === user.id || !apps) return null
  const mine = apps.find((app) => app.jobId === job.id && app.status !== 'CANCELLED')
  if (mine) return { sent: mine.status }
  // Still loading the ID check: the form opens and the server has the last word.
  return idStatus != null && idStatus !== 'APPROVED' ? 'verify' : 'apply'
}
