import { useState } from 'react'
import { useAuth } from '@/lib/auth'
import { landmarkFor, withLandmark } from '@/lib/landmark-memory'
import { readLandmarks, writeLandmarks } from '@/lib/landmark-store'

/** A landmark box that starts with what this user typed last time in the same barangay. Call `remember` after the request went through. */
export function useLandmark(locationKey: string) {
  const { user } = useAuth()
  const [typed, setTyped] = useState<string | null>(null)
  const landmark = typed ?? landmarkFor(readLandmarks(), user?.id, locationKey)
  const remember = () => {
    if (user) writeLandmarks(withLandmark(readLandmarks(), user.id, locationKey, landmark))
  }
  /** Null goes back to the remembered one. */
  return { landmark, setLandmark: setTyped as (value: string | null) => void, remember }
}
