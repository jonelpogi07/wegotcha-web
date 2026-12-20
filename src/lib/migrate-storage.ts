// One-time move of localStorage keys from the old Kanto-Jobs names to wegotcha, so nobody is logged out
// or loses settings. Imported first in main.tsx so it runs before any module reads storage.
const OLD_PREFIXES: [string, string][] = [['kanto-jobs:', 'wegotcha:'], ['kanto:', 'wegotcha:'], ['kanto_', 'wegotcha_']]

try {
  for (const key of Object.keys(window.localStorage)) {
    const match = OLD_PREFIXES.find(([old]) => key.startsWith(old))
    if (!match) continue
    const next = match[1] + key.slice(match[0].length)
    const value = window.localStorage.getItem(key)
    if (value !== null && window.localStorage.getItem(next) === null) window.localStorage.setItem(next, value)
    window.localStorage.removeItem(key)
  }
} catch {
  // Storage blocked (private mode): nothing to migrate.
}

export {}
