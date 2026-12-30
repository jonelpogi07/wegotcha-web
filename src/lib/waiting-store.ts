import type { WaitingStore } from '@/lib/done'

const KEY = 'wegotcha.waiting'
/** Remembers which orders and stays this browser still waits for, see justFinished(). Without storage nothing pops up. */
export const waitingStore: WaitingStore = {
  read: () => {
    try {
      return localStorage.getItem(KEY) ?? ''
    } catch {
      return ''
    }
  },
  write: (value) => {
    try {
      localStorage.setItem(KEY, value)
    } catch {
      // Private mode: the notification still tells them.
    }
  },
}
