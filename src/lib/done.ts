/** "It is done" signs: a tick on the button that was working, then a short message or a big pop-up. Same file in the app and the website. */
export interface DoneOptions {
  description?: string
  /** Something was cancelled, declined or removed: gray tick instead of the theme colour. */
  gone?: boolean
  action?: { label: string; onPress: () => void }
  /** A <FadeRow id> that is now deleted. It fades away until the fresh list arrives. */
  row?: string
}
export interface DoneMessage extends DoneOptions {
  id: number
  title: string
}

/** Long enough to see the tick before the pop-up closes. */
const TICK_MS = 550
/** The caller closes its pop-up first, so the message is drawn on the page and not on a pop-up that slides away. */
const AFTER_CLOSE_MS = 120

const listeners = new Set<() => void>()
const busyButtons = new Set<() => void>()
const leaving = new Set<string>()
let hosts: object[] = []
let message: DoneMessage | null = null
let big: DoneMessage | null = null
let count = 0
let hideTimer: ReturnType<typeof setTimeout> | undefined
let showTimer: ReturnType<typeof setTimeout> | undefined

const changed = () => listeners.forEach((listener) => listener())
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export function subscribeDone(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
export const currentMessage = () => message
export const currentBig = () => big
export const isLeaving = (row: string) => leaving.has(row)
export const forgetRow = (row: string) => void leaving.delete(row)

/** Only the newest place that can draw the message draws it: in the app a pop-up covers the page. */
export function addHost(host: object) {
  hosts = [...hosts, host]
  changed()
  return () => {
    hosts = hosts.filter((h) => h !== host)
    changed()
  }
}
export const isTopHost = (host: object) => hosts[hosts.length - 1] === host

/** A button that is working now. `onDone` turns its spinner into a tick. */
// shortcut: every working button ticks at once, give buttons ids if two actions ever run side by side
export function addBusyButton(onDone: () => void) {
  busyButtons.add(onDone)
  return () => void busyButtons.delete(onDone)
}

async function tick() {
  if (!busyButtons.size) return
  busyButtons.forEach((onDone) => onDone())
  await wait(TICK_MS)
}

export function hideMessage() {
  clearTimeout(showTimer)
  clearTimeout(hideTimer)
  message = null
  changed()
}

/** Only the message, right away. For quick taps such as Save. */
export function say(title: string, options: DoneOptions = {}) {
  clearTimeout(showTimer)
  clearTimeout(hideTimer)
  message = { ...options, id: ++count, title }
  hideTimer = setTimeout(hideMessage, options.action ? 6000 : 4000)
  changed()
}

/** Call it after the server said yes and before closing the pop-up. */
export async function done(title: string, options: DoneOptions = {}) {
  await tick()
  if (options.row) {
    leaving.add(options.row)
    changed()
  }
  clearTimeout(showTimer)
  showTimer = setTimeout(() => say(title, options), AFTER_CLOSE_MS)
}

/** The full pop-up for big moments: gig posted, order placed, booking sent. */
export async function celebrate(title: string, options: DoneOptions = {}) {
  await tick()
  hideMessage()
  showTimer = setTimeout(() => {
    big = { ...options, id: ++count, title }
    changed()
  }, AFTER_CLOSE_MS)
}
export function closeBig() {
  big = null
  changed()
}

/** What this device still waits for: "order:12", "stay:7". */
export interface WaitingStore {
  read: () => string
  write: (value: string) => void
}
/**
 * True once, when something this device saw waiting is now finished. The other person finished it, so nobody
 * tapped a button here. Something first seen finished is old news: false.
 */
export function justFinished(store: WaitingStore, key: string, state: 'waiting' | 'finished' | 'over'): boolean {
  const keys = store.read().split(',').filter(Boolean)
  const known = keys.includes(key)
  if (state === 'waiting') {
    if (!known) store.write([...keys, key].slice(-60).join(','))
    return false
  }
  if (known) store.write(keys.filter((k) => k !== key).join(','))
  return known && state === 'finished'
}
