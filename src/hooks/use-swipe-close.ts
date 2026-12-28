import { useRef, type TouchEvent } from 'react'
import { startsSwipeDown, swipeCloses } from '@/lib/swipe-close'

/** Swipe down to close a bottom sheet: spread the result on the sheet, which is also what scrolls. */
export function useSwipeClose(onClose: () => void, locked: boolean) {
  const from = useRef<{ x: number; y: number; at: number; pulling: boolean } | null>(null)
  const settle = (sheet: HTMLElement) => {
    from.current = null
    sheet.style.transition = ''
    sheet.style.transform = ''
  }
  return {
    onTouchStart: (event: TouchEvent<HTMLElement>) => {
      const touch = event.touches[0]
      const field = (event.target as Element).closest('textarea')
      // Scrolled content, or a long message, scrolls first.
      const free = !locked && event.touches.length === 1 && event.currentTarget.scrollTop <= 0 && !(field && field.scrollTop > 0)
      from.current = free ? { x: touch.clientX, y: touch.clientY, at: event.timeStamp, pulling: false } : null
    },
    onTouchMove: (event: TouchEvent<HTMLElement>) => {
      const start = from.current
      if (!start) return
      const dx = event.touches[0].clientX - start.x
      const dy = event.touches[0].clientY - start.y
      if (!start.pulling) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) <= 6) return
        // The first real move decides: anything but down is a scroll.
        if (!startsSwipeDown(dx, dy)) {
          from.current = null
          return
        }
        start.pulling = true
      }
      event.currentTarget.style.transition = 'none'
      event.currentTarget.style.transform = `translateY(${Math.max(0, dy)}px)`
    },
    onTouchEnd: (event: TouchEvent<HTMLElement>) => {
      const start = from.current
      if (!start?.pulling) return
      const dy = event.changedTouches[0].clientY - start.y
      const closes = swipeCloses(dy, dy / Math.max(1, event.timeStamp - start.at))
      settle(event.currentTarget)
      if (closes) onClose()
    },
    onTouchCancel: (event: TouchEvent<HTMLElement>) => settle(event.currentTarget),
  }
}
