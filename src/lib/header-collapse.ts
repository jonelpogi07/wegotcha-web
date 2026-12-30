// Collapsing Explore header, same rules as the app's header-collapse.ts.
/** Cumulative downward scroll (px) needed to hide the header... */
export const HIDE_THRESHOLD = 45
/** ...once the feed is scrolled this far (px) past the space the hidden header leaves. Must stay above NEAR_TOP. */
export const HIDE_MIN_TOP = 90
/** Within this distance (px) of where the feed starts under the hidden header, scrolling up brings it back; nowhere else does. */
export const NEAR_TOP = 80

/**
 * A short feed would be squashed by the hidden header's lost space and bounce it back, so only hide it when a
 * comfortable stretch of feed remains (three near-top zones) that is not in the reveal zone.
 */
export function canCollapseHeader(scrollRange: number, hideDistance: number, nearTop: number): boolean {
  return scrollRange - hideDistance > nearTop * 3
}

export type CollapseState = { collapsed: boolean; lastY: number; downTotal: number }

/**
 * Where a tab's list belongs. A hidden header leaves `gap` px of empty space above every feed, so a tab that was not
 * scrolled past it starts just after it, right under the tab strip (PWA).
 */
export const pageOffset = (saved: number, hidden: boolean, gap: number) => (hidden ? Math.max(saved, gap) : saved)

/** One scroll step. Scrolling down far enough hides the header; scrolling up only reveals it near the top. */
export function nextCollapse(s: CollapseState, y: number, hideDistance = 0): CollapseState {
  const delta = y - s.lastY
  if (delta === 0) return s
  if (delta < 0) return { collapsed: s.collapsed && y > NEAR_TOP + hideDistance, lastY: y, downTotal: 0 }
  const downTotal = s.downTotal + delta
  if (!s.collapsed && downTotal >= HIDE_THRESHOLD && y > HIDE_MIN_TOP + hideDistance) {
    return { collapsed: true, lastY: y, downTotal: 0 }
  }
  return { collapsed: s.collapsed, lastY: y, downTotal }
}
