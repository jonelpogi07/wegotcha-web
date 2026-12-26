// People a store, service or stay owner lets work there. The server decides what they may do. No `@/` imports: node --test cannot resolve the alias.
export type BusinessKind = 'MERCHANT' | 'SERVICE' | 'PROPERTY'

export const KIND_LABELS: Record<BusinessKind, string> = { MERCHANT: 'Store', SERVICE: 'Services', PROPERTY: 'Stay' }

export const businessKindOf = (param: string | undefined): BusinessKind | null => {
  const kind = param?.toUpperCase()
  return kind === 'MERCHANT' || kind === 'SERVICE' || kind === 'PROPERTY' ? kind : null
}

/** Where a staff member works. Alerts link here too. */
export const workPath = (kind: BusinessKind, id: number) => `/work/${kind.toLowerCase()}/${id}`
/** Where the owner manages staff. */
export const staffPath = (kind: BusinessKind, id: number) => `/staff/${kind.toLowerCase()}/${id}`

/** Order and stay notes are written to the owner; staff read them about the owner. */
export const ownersMoney = (text: string) => text.replace(/\byour (GCash|GigCoins)\b/g, "the owner's $1")

export const ASK_OWNER = 'Ask the owner to check this payment. Only they can confirm it.'
