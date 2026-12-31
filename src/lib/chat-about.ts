import type { ApplicationStatus, ChatThreadDTO } from '../types'

export type ChatKind = 'Gig' | 'Service' | 'Store' | 'Delivery' | 'Stay'
export type ChatAbout = { kind: ChatKind; title: string; status: ApplicationStatus | null; link: string | null }

type Thread = Pick<ChatThreadDTO, 'id' | 'posterId'> & {
  jobId: number | null
  jobTitle: string | null
  jobStatus: string | null
  applicationStatus: ApplicationStatus | null
  serviceBooking?: boolean | null
  asStaff?: boolean | null
}

/** What a chat is about: its kind, title, status and the page it opens. Order and stay chats carry their number in the thread id. */
export function chatAbout(thread: Thread, myId: number | undefined): ChatAbout {
  const raw = thread.jobTitle ?? ''
  if (thread.id <= -4_000_000_000 && thread.id > -5_000_000_000) {
    return { kind: 'Store', title: raw.replace(/^Store · /, ''), status: null, link: `/orders/${-thread.id - 4_000_000_000}` }
  }
  if (thread.id <= -3_000_000_000) {
    // With the client, or (5 billion) with the store.
    const order = -thread.id - (thread.id <= -5_000_000_000 ? 5_000_000_000 : 3_000_000_000)
    return { kind: 'Delivery', title: `${raw.replace(/^Delivery · /, '')} · Order #${order}`, status: null, link: `/orders/${order}` }
  }
  if (thread.id <= -2_000_000_000) {
    const pill = thread.posterId === myId ? 'incoming' : 'mine'
    return { kind: 'Stay', title: raw, status: null, link: thread.asStaff ? null : `/explore?tab=properties&pill=${pill}` }
  }
  return {
    kind: thread.serviceBooking ? 'Service' : 'Gig',
    title: raw,
    status: thread.jobStatus === 'CANCELLED' ? 'CANCELLED' : thread.applicationStatus,
    link: thread.jobId == null ? null : `/jobs/${thread.jobId}`,
  }
}
