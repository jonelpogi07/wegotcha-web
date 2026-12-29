import { useEffect, useState } from 'react'

/** Height the phone keyboard covers at the bottom of the page. Browsers do not move fixed bars above it by themselves. */
export function useKeyboardInset() {
  const [inset, setInset] = useState(0)
  useEffect(() => {
    const view = window.visualViewport
    if (!view) return
    const update = () => {
      const covered = window.innerHeight - view.height - view.offsetTop
      // Small differences are the browser's own bars, and a zoomed page is not a keyboard.
      setInset(view.scale > 1.01 || covered < 80 ? 0 : Math.round(covered))
    }
    update()
    view.addEventListener('resize', update)
    view.addEventListener('scroll', update)
    return () => {
      view.removeEventListener('resize', update)
      view.removeEventListener('scroll', update)
    }
  }, [])
  return inset
}
