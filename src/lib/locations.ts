import { normalizeSearchText } from './catalog-search.ts'

/** "Bamban, Tarlac" -> its barangays, for the whole Philippines. */
export type Places = Map<string, string[]>

let loading: Promise<Places> | null = null

/** The full list is large, so it loads only when a form needs it. A failed load can be tried again. */
export function loadPlaces(): Promise<Places> {
  loading ??= import('./barangays.ts')
    .then(({ BARANGAYS }) => new Map(BARANGAYS.split('\n').map((line): [string, string[]] => {
      const [city, ...barangays] = line.split('|')
      return [city, barangays]
    })))
    .catch((cause) => {
      loading = null
      throw cause
    })
  return loading
}

const SHORT_FORMS: Record<string, string> = { sto: 'santo', sta: 'santa', brgy: 'barangay', bgy: 'barangay' }

function fold(text: string) {
  return normalizeSearchText(text).split(' ').map((word) => SHORT_FORMS[word] ?? word).join(' ')
}

/** Names where every typed word starts a word of the name; names starting with the typed text come first. */
function search(names: string[], query: string): string[] {
  const typed = fold(query)
  // "Manila City" and "City of Tagum" are Manila and Tagum City here.
  const all = typed.split(' ')
  const key = all.filter((word) => word !== 'city' && word !== 'of')
  const words = key.length ? key : all
  const exact: string[] = []
  const first: string[] = []
  const rest: string[] = []
  for (const name of names) {
    const folded = fold(name)
    const parts = folded.split(' ')
    if (!words.every((word) => parts.some((part) => part.startsWith(word)))) continue
    if (folded.startsWith(typed)) exact.push(name)
    else if (folded.startsWith(words.join(' '))) first.push(name)
    else rest.push(name)
  }
  return [...exact, ...first, ...rest]
}

/** Suggestions for a typed city or town; none until something is typed. */
export const findCities = (places: Places, query: string): string[] =>
  normalizeSearchText(query) ? search([...places.keys()], query).slice(0, 50) : []

/** The city's barangays, narrowed by the typed text. */
export const findBarangays = (places: Places, city: string, query: string): string[] => {
  const all = places.get(city) ?? []
  return normalizeSearchText(query) ? search(all, query) : all
}

/** `barangay|city` a form starts with: the user's own barangay, else empty so they choose. */
export function defaultLocationKey(user: { barangay?: string | null; city?: string | null } | null | undefined): string {
  return user?.barangay && user.city ? `${user.barangay}|${user.city}` : ''
}

/** Voice posting listens for places in the user's own city only: many barangay names repeat across the country. */
let own: { city: string; barangays: string[] } = { city: '', barangays: [] }

export async function loadOwnCity(city: string | null | undefined): Promise<void> {
  own = { city: city ?? '', barangays: [] }
  if (!city) return
  const barangays = (await loadPlaces()).get(city) ?? []
  if (own.city === city) own = { city, barangays }
}

export const isOwnBarangay = (name: string) => own.barangays.includes(name)

// shortcut: barangay names that are also everyday words ("sa bahay ko"); add more when one is misheard.
const EVERYDAY = new Set(['bahay', 'bayan'])

/** Whole words only ("Barangay 1" is not in "Barangay 12"); a one-word name must follow "in", "sa" or similar ("Location:" is what the voice sheet writes). */
function isSpoken(text: string, name: string) {
  const folded = fold(name)
  if (!folded || EVERYDAY.has(folded)) return false
  if (folded.includes(' ')) return ` ${text} `.includes(` ${folded} `)
  return new RegExp(`(?:^| )(?:in|at|from|to|sa|taga|barangay|location|location is) ${folded}(?: |$)`).test(text)
}

/** The user's own barangay names, city or province heard in a spoken text. */
export function spokenPlace(transcript: string): { barangay?: string; city: string; area: string } | undefined {
  if (!own.city) return undefined
  const text = fold(transcript)
  const barangay = own.barangays.filter((name) => isSpoken(text, name)).sort((a, b) => b.length - a.length)[0]
  const [town, province = ''] = own.city.split(', ')
  if (barangay) return { barangay, city: own.city, area: `${barangay}, ${town}` }
  // People say "sa Tagum", not "sa Tagum City".
  if (isSpoken(text, town) || isSpoken(text, town.replace(/ City$/, ''))) return { city: own.city, area: own.city }
  if (isSpoken(text, province)) return { city: own.city, area: province }
  return undefined
}
