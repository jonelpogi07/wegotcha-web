import { t } from '@/lib/t'
import { celebrate, done } from '@/lib/done'
import { formatPay } from '@/lib/format'
import type { ApplicationDTO } from '@/types'

/** What a gigster or service provider sees after answering an invitation, offer or booking. Being hired is a big moment. */
export function answered(app: ApplicationDTO, accept: boolean) {
  if (!accept) return done(t('Declined'), { gone: true })
  if (app.status !== 'ACCEPTED') return done(t('Accepted'), { description: t('The client has been notified. Contact details unlock once you are hired.') })
  const { job } = app
  const note = t('Contact numbers and the exact place show now.')
  return celebrate(job?.targetProviderId ? t('Booking accepted!') : t('You\'re hired!'), {
    description: job ? `${t('Price: {0}.', formatPay(job.amount, job.compensationType))} ${note}` : note,
  })
}
