import type { ChatMessageDTO } from '@/types'

/** Where the next poll starts: back at my first message they have not read, so "Sent" can turn into "Read". */
export function pollFrom(messages: ChatMessageDTO[], cursor: number | undefined, me: number | null | undefined): number | undefined {
  // The server sends at most 200 messages a poll; looking back 100 leaves room for new ones.
  const waiting = messages.slice(-100).find((m) => m.senderId === me && !m.readAt)
  return cursor == null || !waiting ? cursor : Math.min(cursor, waiting.id - 1)
}

/** Newer copies replace older ones, in id order. */
export function mergeChat(cached: ChatMessageDTO[], fresh: ChatMessageDTO[]): ChatMessageDTO[] {
  const byId = new Map([...cached, ...fresh].map((m) => [m.id, m]))
  return [...byId.values()].sort((a, b) => a.id - b.id)
}
