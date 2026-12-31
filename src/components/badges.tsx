import { t } from '@/lib/t'
import { BadgeCheck, CalendarClock, Clock, RefreshCw, Zap, ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/utils'
import { APPLICATION_STATUS_LABELS, JOB_STATUS_LABELS, PAYMENT_LABELS, formatSchedule } from '@/lib/format'
import type { ApplicationStatus, JobStatus, JobTiming, PaymentMethod } from '@/types'

const pill = 'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold leading-4'

/** With `scheduledAt`, a scheduled gig shows its date and time. Leave it out where the date is already next to the badge. */
export function UrgencyBadge({ timing, scheduledAt, className }: { timing: JobTiming; scheduledAt?: string | null; className?: string }) {
  if (timing === 'URGENT') {
    return (
      <span className={cn(pill, 'bg-primary text-primary-foreground', className)}>
        <Zap className="size-3" aria-hidden="true" />
        {t('Urgent / Today')}
      </span>
    )
  }
  if (timing === 'SCHEDULED') {
    return (
      <span className={cn(pill, 'bg-secondary text-foreground', className)}>
        <CalendarClock className="size-3" aria-hidden="true" />
        {scheduledAt ? formatSchedule({ timing, scheduledAt }) : t('Scheduled')}
      </span>
    )
  }
  return (
    <span className={cn(pill, 'bg-secondary text-muted-foreground', className)}>
      <Clock className="size-3" aria-hidden="true" />
      {t('Flexible')}
    </span>
  )
}

const PAYMENT_STYLES: Record<PaymentMethod, string> = {
  CASH: 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)] dark:border-[var(--accent-border)] dark:bg-[var(--accent-soft)] dark:text-[var(--accent-ink)]',
  GCASH: 'border-info-border bg-info-soft text-info-ink',
}

export function PaymentPill({ method }: { method: PaymentMethod }) {
  return <span className={cn(pill, 'border', PAYMENT_STYLES[method])}>{PAYMENT_LABELS[method]}</span>
}

const VERIFIED_LABELS = { phone: t('Phone verified'), id: t('ID verified'), partner: t('Verified') }

export function VerifiedBadge({ kind = 'phone', compact = false }: { kind?: keyof typeof VERIFIED_LABELS; compact?: boolean }) {
  const Icon = kind === 'id' ? ShieldCheck : BadgeCheck
  const label = VERIFIED_LABELS[kind]
  if (compact) {
    return (
      <span className="inline-flex shrink-0" role="img" aria-label={label} title={label}>
        <Icon className="size-4 fill-success text-background" aria-hidden="true" />
      </span>
    )
  }
  return (
    <span className={cn(pill, 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)] dark:border-[var(--accent-border)] dark:bg-[var(--accent-soft)] dark:text-[var(--accent-ink)]')}>
      <Icon className="size-3.5" aria-hidden="true" />
      {label}
    </span>
  )
}

/** One icon next to a name. An approved ID also means a verified phone, so the ID badge replaces the phone one. */
export function UserBadge({ user }: { user: { idVerified?: boolean; phoneVerified: boolean } }) {
  if (!user.idVerified && !user.phoneVerified) return null
  return <VerifiedBadge kind={user.idVerified ? 'id' : 'phone'} compact />
}

const JOB_STATUS_STYLES: Record<JobStatus, string> = {
  OPEN: 'bg-primary-soft text-[var(--accent-ink)]',
  IN_PROGRESS: 'bg-info-soft text-info-ink',
  COMPLETED: 'bg-primary-soft text-[var(--accent-ink)]',
  CANCELLED: 'bg-secondary text-muted-foreground',
}

export function JobStatusBadge({ status }: { status: JobStatus }) {
  return <span className={cn(pill, JOB_STATUS_STYLES[status])}>{JOB_STATUS_LABELS[status]}</span>
}

const APP_STATUS_STYLES: Record<ApplicationStatus, string> = {
  INVITED: 'bg-primary-soft text-[var(--accent-ink)]',
  PENDING: 'bg-secondary text-foreground',
  SCREENING: 'bg-info-soft text-info-ink',
  OFFERED: 'bg-warning-soft text-warning-ink',
  ACCEPTED: 'bg-success-soft text-success-ink',
  REJECTED: 'bg-secondary text-muted-foreground',
  CANCELLED: 'bg-secondary text-muted-foreground',
}

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  return <span className={cn(pill, APP_STATUS_STYLES[status])}>{APPLICATION_STATUS_LABELS[status]}</span>
}

/** An application on a gig that went to someone else. */
export function NotChosenBadge() {
  return <span className={cn(pill, APP_STATUS_STYLES.REJECTED)}>{t('Not chosen')}</span>
}

export function SkillTag({ children }: { children: string }) {
  return (
    <span className="inline-flex items-center rounded-md bg-secondary px-2 py-1 text-xs font-medium text-foreground">
      {children}
    </span>
  )
}

export function NegotiableBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        pill,
        'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)] dark:border-[var(--accent-border)] dark:bg-[var(--accent-soft)] dark:text-[var(--accent-ink)]',
        className,
      )}
      aria-label={t('Negotiable rate')}
    >
      <RefreshCw className="size-3" aria-hidden="true" />
      {t('Negotiable')}
    </span>
  )
}
