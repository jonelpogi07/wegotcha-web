import type { GigsterServiceDTO, NearbyGigsterDTO, UserDTO } from '@/types'

/** My own row of the Gigsters list, which the server leaves out. Same fields as the server sends clients, minus distance. */
export function gigsterPreview(user: UserDTO, services: GigsterServiceDTO[]): NearbyGigsterDTO {
  const active = services.filter((s) => s.isActive)
  return {
    id: user.id,
    fullName: user.fullName,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    barangay: user.barangay,
    city: user.city,
    ratingAverage: user.ratingAverage,
    ratingCount: user.ratingCount,
    completedGigs: user.completedGigs ?? 0,
    phoneVerified: user.phoneVerified,
    idVerified: user.idVerified,
    skills: [...new Set(active.flatMap((s) => s.skill ?? []))],
    availableDays: user.availableDays ?? [],
    rateType: user.rateType ?? null,
    isNegotiable: user.isNegotiable === true,
    services: active,
  }
}

/** Store and partner-service owners belong in their own tabs, so the server keeps them out of the Gigsters list. Undefined means not known yet. */
export function listedAsGigster({ merchant, provider }: { merchant: unknown; provider: unknown }): boolean | undefined {
  if (merchant || provider) return false
  return merchant === undefined || provider === undefined ? undefined : true
}
