/** Rules of the Post a gig screen. No `@/` imports: node --test cannot resolve the alias. */

const ORDER = ['title', 'amount', 'venue', 'schedule', 'pastDate', 'payment', 'photos'] as const
export type GigProblem = (typeof ORDER)[number]

/** The one thing Post brings the user to. */
export const firstProblem = (errors: Partial<Record<GigProblem, unknown>>): GigProblem | null => ORDER.find((key) => errors[key]) ?? null

export function priceState(amount: string, min: number): 'empty' | 'low' | 'ok' {
  if (amount.trim() === '') return 'empty'
  return Number(amount) >= min ? 'ok' : 'low'
}

/** Only what the user typed or added; the place and landmark fill themselves in. */
export const hasDraft = (form: { title: string; description: string; amount: string; photos: number }) =>
  Boolean(form.title.trim() || form.description.trim() || form.amount || form.photos)

/** The words wrap on the card but are saved as one line. */
export const oneLine = (text: string) => text.replace(/\s*[\r\n]+\s*/g, ' ')

/** A service price may have centavos: digits, one dot, two decimals. */
export const priceText = (text: string) => /^\d{0,8}(\.\d{0,2})?/.exec(text.replace(/[^\d.]/g, ''))![0]
