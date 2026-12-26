import { t } from './t.ts'
export function cleanPhone(value: string): string {
  return value.replace(/[^\d+]/g, '')
}

/** Same rule as the server. Null when the number can be saved. */
export function phoneError(value: string): string | null {
  return /^(09\d{9}|\+639\d{9})$/.test(cleanPhone(value)) ? null : t('Enter your mobile number, like 0917 123 4567.')
}
