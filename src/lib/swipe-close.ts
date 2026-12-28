/** A finger that moves mostly down, past a small shake. */
export const startsSwipeDown = (dx: number, dy: number) => dy > 6 && dy > Math.abs(dx) * 1.2

/** Let go after a long pull, or a quick flick, closes a bottom sheet. `vy` is in pixels per millisecond. */
export const swipeCloses = (dy: number, vy: number) => dy > 100 || (dy > 30 && vy > 0.5)
