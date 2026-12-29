import { t } from '@/lib/t'
import { useEffect, useMemo, useState } from 'react'
import { X } from 'lucide-react'
import { toast } from 'sonner'
import { UrgencyBadge } from '@/components/badges'
import { BrandLoader } from '@/components/brand-loader'
import { Button } from '@/components/ui/button'
import { usePostJobModal } from '@/context/PostJobModalContext'
import { useMyJobs, useRefreshAll } from '@/hooks/use-api'
import { formatPay, formatSchedule } from '@/lib/format'
import { gigPlace } from '@/lib/geo'
import { isPastDue } from '@/lib/gig-time'
import { cn, initials } from '@/lib/utils'
import { api } from '@/services/api'
import type { ApplicationDTO, JobCategory, NearbyGigsterDTO } from '@/types'

/** Pick one of my open gigs to invite this gigster to. */
export function InviteGigsterModal({ gigster, onClose }: { gigster: NearbyGigsterDTO; onClose: () => void }) {
  const { open: openPostJob } = usePostJobModal()
  const refreshAll = useRefreshAll()
  const [invitingGigId, setInvitingGigId] = useState<number | null>(null)
  const [appsByGig, setAppsByGig] = useState<Record<number, ApplicationDTO[]>>({})
  const { data: myJobsData, isLoading } = useMyJobs()
  // Past-due scheduled gigs can't be done any more, so nobody should be invited to them.
  // A direct booking already belongs to one gigster, so it is not a gig to invite others to.
  const openGigs = useMemo(() => myJobsData?.content.filter((j) =>
    j.status === 'OPEN' && j.visibility !== 'DIRECT' && !isPastDue(j, new Date())) ?? [], [myJobsData])

  useEffect(() => {
    let cancelled = false
    Promise.all(openGigs
      .filter((gig) => gig.sourceType === 'SERVICE' || gig.isScreened)
      .map(async (gig) => [gig.id, await api.jobs.applications(gig.id)] as const)).then((results) => {
      if (cancelled) return
      const map: Record<number, ApplicationDTO[]> = {}
      for (const [id, page] of results) map[id] = page.content
      setAppsByGig(map)
    }).catch(() => {})
    return () => {
      cancelled = true
    }
  }, [openGigs])

  async function handleInvite(gigId: number) {
    setInvitingGigId(gigId)
    try {
      await api.jobs.inviteGigsterToGig(gigId, {
        id: gigster.id,
        name: gigster.fullName,
        avatarInitials: initials(gigster.fullName),
        rating: gigster.ratingAverage,
        completedGigs: gigster.completedGigs,
        barangay: gigster.barangay,
        skills: gigster.skills as JobCategory[],
        phone: undefined,
      })
      toast.success(t('Invitation sent to {0}!', gigster.fullName))
      onClose()
      await refreshAll()
    } catch (e) {
      toast.error(t('Could not send invitation'), { description: e instanceof Error ? e.message : t('Please try again.') })
    } finally {
      setInvitingGigId(null)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="invite-modal-title">
      <div className="w-full max-w-md rounded-2xl bg-card p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 id="invite-modal-title" className="text-lg font-bold">
            {t('Invite {0} to a Gig', gigster.fullName)}
          </h2>
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground"
            onClick={onClose}
            aria-label={t('Close modal')}
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        {isLoading ? <BrandLoader /> : openGigs.length === 0 ? (
          <div className="mt-4 flex flex-col items-center gap-3 text-center text-sm text-muted-foreground">
            <p>{t('You don\'t have any open gigs to invite this gigster to.')}</p>
            <Button
              className="mt-2"
              onClick={() => {
                onClose()
                openPostJob()
              }}
            >
              {t('Post a Gig')}
            </Button>
          </div>
        ) : (
          <ul className="mt-4 max-h-60 overflow-y-auto flex flex-col gap-2">
            {openGigs.map((gig) => {
              const apps = appsByGig[gig.id] ?? []
              const norm = (s?: string | null) => s?.trim().toLowerCase()
              const match = apps.find((app) => {
                const st = app.status.toLowerCase()
                if (!['invited', 'pending', 'screening', 'accepted'].includes(st)) return false
                return (
                  app.applicant.id === gigster.id ||
                  norm(app.applicant.fullName) === norm(gigster.fullName)
                )
              })
              const already = !!match
              const badge = match
                ? match.status.toLowerCase() === 'invited'
                  ? t('Already Invited')
                  : t('Already Applied')
                : null
              return (
                <li key={gig.id}>
                  <button
                    type="button"
                    className={cn(
                      'w-full text-left rounded-xl border border-border bg-background p-3 hover:bg-secondary/50 transition disabled:opacity-50 disabled:cursor-not-allowed',
                      already && 'pointer-events-none opacity-60',
                    )}
                    onClick={() => handleInvite(gig.id)}
                    disabled={invitingGigId === gig.id || already}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{gig.title}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span className="font-bold text-success-ink">{formatPay(gig.amount, gig.compensationType)}</span>
                          <UrgencyBadge timing={gig.timing} />
                          <span>{gig.landmark || gigPlace({ hasPlace: gig.hasPlace })}</span>
                          <span>{formatSchedule(gig)}</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        {badge ? (
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">{badge}</span>
                        ) : null}
                        {invitingGigId === gig.id && (
                          <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--accent-ink)]">
                            <span className="size-3.5 animate-spin rounded-full border-2 border-[var(--accent-ink)] border-t-transparent" aria-hidden="true" />
                            {t('Inviting...')}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
