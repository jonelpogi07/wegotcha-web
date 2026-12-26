const KEY = 'wegotcha:landmarks'
// Storage can be blocked (private mode, full): the box then just starts empty.
export const readLandmarks = () => {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}
export const writeLandmarks = (value: string) => {
  try {
    localStorage.setItem(KEY, value)
  } catch {
    // nothing to remember
  }
}

/** Signing out forgets them: they hint at where someone lives. */
export const forgetLandmarks = () => {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // nothing was kept
  }
}
