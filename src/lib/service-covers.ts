import type { GigsterServiceDTO } from '@/types'

/** The swipeable pictures of a gigster card: active services, those with a photo first; empty when none has one. */
export function serviceCovers(services: GigsterServiceDTO[] | undefined) {
  const active = (services ?? []).filter((s) => s.isActive)
  const withPhoto = active.filter((s) => s.image)
  if (withPhoto.length === 0) return []
  return [...withPhoto, ...active.filter((s) => !s.image)].map((s) => ({ id: s.id, src: s.image, title: s.name, rate: s.rate }))
}
