import type { IdType } from '../types/index.ts'

export const ID_TYPE_LABELS: Record<IdType, string> = {
  NATIONAL_ID: 'National ID',
  DRIVERS_LICENSE: "Driver's license",
  PASSPORT: 'Passport',
  UMID: 'UMID',
  POSTAL_ID: 'Postal ID',
  PRC_ID: 'PRC ID',
  VOTERS_ID: "Voter's ID",
}

export type IdCheckFields = {
  idType: IdType | ''
  idNumber: string
  birthDate: string
  hasIdPhoto: boolean
  hasSelfie: boolean
  consent: boolean
}

/** Whole years on `today`; both are "YYYY-MM-DD". */
export function ageOn(birthDate: string, today: string): number {
  const years = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4))
  return today.slice(5) < birthDate.slice(5) ? years - 1 : years
}

/** Same rules as the server. Returns the first problem, or null when it can be sent. */
export function idCheckError(f: IdCheckFields, today: string): string | null {
  if (!f.idType) return 'Choose your ID type'
  if (f.idNumber.replace(/[^a-z0-9]/gi, '').length < 5) return 'Enter the ID number as it is on your ID'
  if (!f.birthDate) return 'Enter your birth date'
  if (ageOn(f.birthDate, today) < 18) return 'You must be 18 or older to earn on wegotcha.'
  if (!f.hasIdPhoto) return 'Add a photo of your ID'
  if (!f.hasSelfie) return 'Add a selfie holding your ID'
  if (!f.consent) return 'Agree to the ID check first'
  return null
}
