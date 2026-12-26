import { tl } from './tl.ts'

/** Screen text. The English words are the key; Tagalog shows when it is chosen in Settings. `{0}` is filled by the first extra value. */
export function t(english: string, ...values: unknown[]): string {
  const text = ((globalThis as { __wegotchaLang?: string }).__wegotchaLang === 'tl' && tl[english]) || english
  if (!values.length) return text
  return text.replace(/\{(\d+)\}/g, (_, i) => {
    const value = values[Number(i)]
    return value === null || value === undefined || typeof value === 'boolean' ? '' : String(value)
  })
}
