// The landmark someone typed last time, kept on this device per place. One account at a time: another one replaces it.
type Saved = { userId: number; places: Record<string, string> }

function read(raw: string | null | undefined): Saved | null {
  try {
    const saved = JSON.parse(raw ?? '') as Saved
    return saved?.places ? saved : null
  } catch {
    return null
  }
}

export function landmarkFor(raw: string | null | undefined, userId: number | undefined, place: string): string {
  const saved = read(raw)
  return saved && saved.userId === userId ? (saved.places[place] ?? '') : ''
}

/** What to store after a gig, booking or order went through. A blank landmark forgets the old one. */
export function withLandmark(raw: string | null | undefined, userId: number, place: string, landmark: string): string {
  const saved = read(raw)
  const places = { ...(saved?.userId === userId ? saved.places : {}) }
  if (landmark.trim()) places[place] = landmark.trim()
  else delete places[place]
  return JSON.stringify({ userId, places })
}
