import { useEffect } from 'react'
import { celebrate, justFinished } from '@/lib/done'
import { formatPay } from '@/lib/format'
import { t } from '@/lib/t'
import { waitingStore } from '@/lib/waiting-store'
import type { JobPostDTO } from '@/types'

/**
 * Says once that a job is done, to the person who did not tap Complete: the client completes a gig, the
 * provider completes a service booking. Give a gigster only the jobs they were hired for.
 */
export function useFinishedJobs(side: 'gigster' | 'client', jobs: (JobPostDTO | null | undefined)[] | undefined, rate: (jobId: number) => void) {
  const seen = (jobs ?? []).map((job) => `${job?.id}:${job?.status}`).join()
  useEffect(() => {
    for (const job of jobs ?? []) {
      if (!job || (job.targetProviderId != null) !== (side === 'client')) continue
      const state = job.status === 'COMPLETED' ? 'finished' : job.status === 'CANCELLED' ? 'over' : 'waiting'
      if (!justFinished(waitingStore, `job:${job.id}`, state)) continue
      const onPress = () => rate(job.id)
      void (side === 'client'
        ? celebrate(t('Your booking is completed!'), { description: job.booked?.name ?? job.title, action: { label: t('Rate the service'), onPress } })
        : celebrate(t('Job completed!'), { description: `${job.title} · ${formatPay(job.amount, job.compensationType)}`, action: { label: t('Rate the client'), onPress } }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, side])
}
