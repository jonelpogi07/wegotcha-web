/** What a finished invite pays, in words. The admin can set either side to 0. */
export function inviteReward(inviterCoins: number, friendCoins: number): string {
  if (inviterCoins > 0 && friendCoins > 0) return inviterCoins === friendCoins ? `You both get ${inviterCoins} GigCoins` : `You get ${inviterCoins} GigCoins and your friend gets ${friendCoins}`
  return inviterCoins > 0 ? `You get ${inviterCoins} GigCoins` : `Your friend gets ${friendCoins} GigCoins`
}

export const inviteText = (code: string) => `Join me on wegotcha. Enter my code ${code} in Profile, Invites and promo codes.`
export const invitePath = (code: string) => `/invite/${code}`

/** A code from a link, or null when it does not look like one. */
export const readInviteCode = (value: string | null | undefined) => (value && /^[0-9A-Za-z]{4,20}$/.test(value) ? value.toUpperCase() : null)
