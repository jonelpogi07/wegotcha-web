import type { GigsterServiceRequest, JobCategory } from '@/types'

/** What the setup form offers, with the service name saved for everyone, so never translated. "Other" says nothing to a client; errands belong to riders. */
export const SETUP_SKILLS: Partial<Record<JobCategory, string>> = {
  HOME_REPAIR: 'Home Repair',
  CLEANING: 'Cleaning',
  EVENTS: 'Events',
  DIGITAL_ADMIN: 'Digital/Admin',
  BEAUTY_GROOMING: 'Beauty & Grooming',
  APPLIANCE_AIRCON: 'Appliance & Aircon Care',
  MOVING_HAULING: 'Moving & Hauling',
  CAREGIVING_PET: 'Caregiving & Pet/Home Sitting',
  TUTORING_LESSONS: 'Tutoring & Lessons',
  PHOTOGRAPHY_MEDIA: 'Photography & Media',
}

type Loaded = { services?: unknown[]; merchant?: unknown; provider?: unknown }

/** Only once everything is known, and never for store or service owners: the Gigsters list leaves them out. */
export function needsGigsterSetup({ services, merchant, provider }: Loaded): boolean {
  return services?.length === 0 && merchant !== undefined && provider !== undefined && !merchant && !provider
}

/** One service per picked skill; null while a picked skill has no price. */
export function setupServices(rates: Partial<Record<JobCategory, string>>): GigsterServiceRequest[] | null {
  const picked = Object.entries(rates) as [JobCategory, string][]
  if (!picked.length || picked.some(([, rate]) => !(Number(rate) >= 1))) return null
  return picked.map(([skill, rate]) => ({
    name: SETUP_SKILLS[skill]!,
    skill,
    description: null,
    image: null,
    rate: Number(rate),
    estimatedDuration: null,
    isActive: true,
  }))
}
