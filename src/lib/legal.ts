/**
 * Legal document version. Bump this together with the text of the Terms, Privacy,
 * Guidelines and Refund pages; every user must accept the new version again.
 * Must match LegalConstants.CURRENT_LEGAL_VERSION in the backend.
 */
import { t } from './t.ts'
export const LEGAL_VERSION = '2026-12-31.2'

/** Owner-supplied support address shown on the Help page and in legal pages. */
export const SUPPORT_EMAIL = 'wegotchaadmin@gmail.com'

export const LEGAL_LINKS = [
  { to: '/terms', label: t('Terms') },
  { to: '/privacy', label: t('Privacy') },
  { to: '/guidelines', label: t('Guidelines') },
  { to: '/refunds', label: t('Refunds') },
  { to: '/help', label: t('Help') },
] as const

/** Reasons a user can pick when reporting a user or a listing. Mirrors ReportService.TARGET_REPORT_REASONS. */
export const TARGET_REPORT_REASONS = [
  'SPAM',
  'SCAM',
  'HARASSMENT',
  'INAPPROPRIATE',
  'FAKE_LISTING',
  'OTHER',
] as const

export type TargetReportReason = (typeof TARGET_REPORT_REASONS)[number]

export const TARGET_REPORT_REASON_LABELS: Record<TargetReportReason, string> = {
  SPAM: t('Spam or repeated ads'),
  SCAM: t('Scam or fraud'),
  HARASSMENT: t('Harassment or threats'),
  INAPPROPRIATE: t('Inappropriate content'),
  FAKE_LISTING: t('Fake listing or fake profile'),
  OTHER: t('Something else'),
}
