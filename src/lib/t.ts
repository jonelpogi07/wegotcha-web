let words: Record<string, string> = {}

/** main.tsx loads the Tagalog words only when they are chosen, and hands them over here. */
export function setWords(next: Record<string, string>): void {
  words = next
}

/** Screen text. The English words are the key; Tagalog shows when it is chosen in Settings. `{0}` is filled by the first extra value. */
export function t(english: string, ...values: unknown[]): string {
  const text = ((globalThis as { __wegotchaLang?: string }).__wegotchaLang === 'tl' && words[english]) || english
  if (!values.length) return text
  return text.replace(/\{(\d+)\}/g, (_, i) => {
    const value = values[Number(i)]
    return value === null || value === undefined || typeof value === 'boolean' ? '' : String(value)
  })
}
