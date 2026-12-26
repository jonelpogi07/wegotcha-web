import type { JobCategory } from '@/types'

// Same file in the website and the app. First match wins, so the narrower categories come first.
// Stems, not whole words: Tagalog adds to both ends (maglinis, palinis, linisin).
const RULES: [JobCategory, RegExp][] = [
  ['APPLIANCE_AIRCON', /\b(?:air-?con\w*|refrigerator|ref|freezer|washing machine|electric fan|appliances?|microwave|rice cooker|telebisyon|tv)\b/],
  ['PHOTOGRAPHY_MEDIA', /\b(?:photo\w*|video\w*|litrato\w*|drone|\w*kuha ng (?:larawan|picture))\b/],
  ['BEAUTY_GROOMING', /\b(?:make-?up|hair\w*|buhok|\w*gupit\w*|barbero|barber|manicure|pedicure|nails?|kuko|masahe|massage|facial|lashes)\b/],
  ['TUTORING_LESSONS', /\b(?:tutor\w*|lessons?|teacher|\w*turuan|\w*turo|assignment|homework|takdang aralin|review(?:er)? (?:sa|for))\b/],
  ['CAREGIVING_PET', /\b(?:yaya|baby-?sit\w*|nanny|caregiver\w*|caregiving|elderly|\w*bantay\w*|\w*alaga\w*|pet|pets|dog|cat|aso|pusa)\b/],
  ['CLEANING', /\b(?:\w*linis\w*|clean\w*|housekeep\w*|maid|kasambahay|laundry|(?:mag|pag|pa|nag)?laba(?:da|han|hin|ndera|ndero)?|\w*plantsa\w*|hugas\w*|(?:mag|pag)hugas\w*|\w*walis\w*)\b/],
  ['MOVING_HAULING', /\b(?:\w*hakot\w*|(?:mag|pag|pa)?lipat(?:in)?|moving|movers?|haul\w*|\w*buhat\w*|truck)\b/],
  ['HOME_REPAIR', /\b(?:repair\w*|fix(?:ing)?|plumb\w*|electric(?:al|ian)|carpent\w*|paint\w*|handyman|tubero|gripo|\w*pintura\w*|\w*pintor|karpintero|elektrisyan|kuryente|mason|bubong|\w*kumpuni\w*|(?:pa|mag|pag)?ayusin|(?:pa|mag|pag)ayos)\b/],
  ['DIGITAL_ADMIN', /\b(?:digital|admin|encod\w*|data entry|design\w*|logo|website|virtual assistant|typing|excel|social media)\b/],
  ['EVENTS', /\b(?:events?|part(?:y|ies)|wedding|cater\w*|kasal|binyag|debut|birthday|kaarawan|fiesta|waiter|waitress|host|emcee|clown|serbidor)\b/],
]

/** The likely category of a gig from its words, or undefined when nothing fits. Never "Errands & Delivery": gigs may not use it. */
export function guessCategory(text: string): JobCategory | undefined {
  const words = text.toLowerCase()
  return RULES.find(([, pattern]) => pattern.test(words))?.[0]
}
