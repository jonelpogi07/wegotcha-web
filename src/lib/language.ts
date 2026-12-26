/** Screen language, kept on this device. main.tsx imports this first, because many labels are built while the files load. */
export type Language = 'en' | 'tl'

const KEY = 'wegotcha_language'
const scope = globalThis as { __wegotchaLang?: string }

try {
  scope.__wegotchaLang = localStorage.getItem(KEY) ?? 'en'
} catch {
  // Storage is blocked: English.
}
if (language() === 'tl') document.documentElement.lang = 'tl'

export function language(): Language {
  return scope.__wegotchaLang === 'tl' ? 'tl' : 'en'
}

/** Reloads, so every label is built again in the chosen language. */
export function setLanguage(next: Language): void {
  localStorage.setItem(KEY, next)
  window.location.reload()
}
