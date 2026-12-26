/** What a finished invite pays, in words. The admin can set either side to 0. */
import { t } from './t.ts'
export function inviteReward(inviterCoins: number, friendCoins: number): string {
  if (inviterCoins > 0 && friendCoins > 0) return inviterCoins === friendCoins ? t('You both get {0} GigCoins', inviterCoins) : t('You get {0} GigCoins and your friend gets {1}', inviterCoins, friendCoins)
  return inviterCoins > 0 ? t('You get {0} GigCoins', inviterCoins) : t('Your friend gets {0} GigCoins', friendCoins)
}

export const inviteText = (code: string) => t('Join me on wegotcha. Enter my code {0} in Profile, Invites and promo codes.', code)
export const invitePath = (code: string) => `/invite/${code}`

/** A code from a link, or null when it does not look like one. */
export const readInviteCode = (value: string | null | undefined) => (value && /^[0-9A-Za-z]{4,20}$/.test(value) ? value.toUpperCase() : null)
