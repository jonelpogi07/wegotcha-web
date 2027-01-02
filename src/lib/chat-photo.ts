/** Chat photos and chat reports. No `@/` imports: node --test cannot resolve the alias. */
import { t } from './t.ts'
import { isStayThread } from './application-access.ts'

export function photoState(message: { type?: string; data?: string }): { url: string } | 'expired' | null {
  if (message.type !== 'photo') return null
  try {
    const url = (JSON.parse(message.data ?? '') as { url?: unknown } | null)?.url
    // The link goes straight into an <img>, so only our image host gets through.
    if (typeof url === 'string' && url.startsWith('https://res.cloudinary.com/')) return { url }
  } catch {
    // Unreadable data is treated as a deleted photo.
  }
  return 'expired'
}

export function canReportChat({ threadId, asStaff, otherId, me }: { threadId: number; asStaff?: boolean | null; otherId: number; me?: number }): boolean {
  // Other negative ids are system threads.
  return (threadId > 0 || isStayThread(threadId)) && !asStaff && otherId !== me
}

/** The server accepts these exact English values; only the label is translated. */
export function chatReportReasons(threadId: number) {
  return [
    { value: 'Data farming / Asking for personal info', label: t('Data farming / Asking for personal info') },
    { value: 'Off-platform contact or payment request', label: t('Off-platform contact or payment request') },
    { value: 'Scam / Fake gig', label: isStayThread(threadId) ? t('Scam') : t('Scam / Fake gig') },
    { value: 'Harassment / Abusive behavior', label: t('Harassment / Abusive behavior') },
    { value: 'Other', label: t('Other') },
  ]
}

export function photoFailure(status: number): 'closed' | 'limit' | 'retry' {
  return status === 409 ? 'closed' : status === 429 ? 'limit' : 'retry'
}

/** The server answers in English; its known photo texts are shown in the chosen language. */
export function photoErrorText(message: string): string {
  switch (message) {
    case "You've reached today's photo limit. You can still send messages.":
      return t("You've reached today's photo limit. You can still send messages.")
    case 'Photos are unavailable until tomorrow. You can still send messages.':
      return t('Photos are unavailable until tomorrow. You can still send messages.')
    case 'This photo is too large to send. Please choose another one.':
      return t('This photo is too large to send. Please choose another one.')
    default:
      return message
  }
}

/** Admin pages: which stay or order a report is about. */
export function reportSubject({ targetKind, targetId }: { targetKind?: string | null; targetId?: number | null }): string | null {
  const kind = targetKind === 'STAY_BOOKING' ? 'Stay booking' : targetKind === 'MERCHANT_ORDER' ? 'Order' : null
  return kind && `${kind} #${targetId ?? '?'}`
}
