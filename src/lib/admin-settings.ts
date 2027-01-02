import type { SystemSettingsDTO, UpdateSystemSettingsRequest } from '@/types'

/** A limit as typed into its box: digits only, capped at 1000. Empty is 0, which means no limit. */
export const limitValue = (typed: string) => Math.min(1000, Number(typed.replace(/\D/g, '')))

/** What the Settings screen edits, from what is saved. An empty Count from date clears it. */
export function settingsForm(value: SystemSettingsDTO): UpdateSystemSettingsRequest {
  return {
    newAccountFreeGigCoins: value.newAccountFreeGigCoins,
    standardScreeningUnlockCost: value.standardScreeningUnlockCost,
    minGigRate: value.minGigRate,
    gcashGigCoinsPerPhp: value.gcashGigCoinsPerPhp,
    gigsterFeePercent: value.gigsterFeePercent,
    inviteInviterCoins: value.inviteInviterCoins,
    inviteFriendCoins: value.inviteFriendCoins,
    merchantsEnabled: value.merchantsEnabled,
    servicesEnabled: value.servicesEnabled,
    propertiesEnabled: value.propertiesEnabled,
    ridersEnabled: value.ridersEnabled,
    riderNearRequired: value.riderNearRequired,
    gcashQrUrl: value.gcashQrUrl ?? undefined,
    gcashAccountName: value.gcashAccountName ?? undefined,
    gcashMobileNumber: value.gcashMobileNumber ?? undefined,
    displayQrUrl: value.displayQrUrl ?? undefined,
    countFrom: value.countFrom ?? '',
    maxActiveGigs: value.maxActiveGigs ?? 0,
    gigPhotosPerDay: value.gigPhotosPerDay ?? 0,
    profilePhotosPerDay: value.profilePhotosPerDay ?? 0,
    reviewPhotosPerDay: value.reviewPhotosPerDay ?? 0,
  }
}
