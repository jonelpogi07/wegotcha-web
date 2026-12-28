import { t } from '@/lib/t'
import { Link } from 'react-router'
import { ChevronRight } from 'lucide-react'
import type { ChatAbout } from '@/lib/chat-about'
import { APPLICATION_STATUS_LABELS } from '@/lib/format'

const KIND_LABELS = { Gig: t('Gig'), Service: t('Service'), Store: t('Store'), Delivery: t('Delivery'), Stay: t('Stay') }
const ROW = 'flex min-h-11 items-center gap-2 px-4'

/** The gig, booking, order or stay a chat is about; click to open it. */
export function ChatAboutBar({ about }: { about: ChatAbout }) {
  const content = (
    <>
      <span className="shrink-0 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-ink)]">{KIND_LABELS[about.kind]}</span>
      <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{about.title}</span>
      {about.status ? <span className="shrink-0 text-xs font-semibold text-muted-foreground">{APPLICATION_STATUS_LABELS[about.status]}</span> : null}
    </>
  )
  if (!about.link) return <div className={ROW}>{content}</div>
  return (
    <Link to={about.link} className={`${ROW} hover:bg-muted`}>
      {content}
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  )
}
