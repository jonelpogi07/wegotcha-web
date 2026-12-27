import type { SystemSettingsDTO, UpdateSystemSettingsRequest } from '@/types'

/** What the Settings screen edits, from what is saved. An empty Count from date clears it. */
export function settingsForm(value: SystemSettingsDTO): UpdateSystemSettingsRequest {
  return {
    newAccountFreeGigCoins: value.newAccountFreeGigCoins,
    standardScreeningUnlockCost: value.standardScreeningUnlockCost,
    minGigRate: value.minGigRate,
    gcashGigCoinsPerPhp: value.gcashGigCoinsPerPhp,
    gigsterBookingFee: value.gigsterBookingFee,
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
  }
}
