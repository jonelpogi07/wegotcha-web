import { language } from '@/lib/language'
import '@/lib/old-domain-redirect'
import '@/lib/migrate-storage'
import { setWords } from '@/lib/t'
import 'leaflet/dist/leaflet.css' // before index.css, which restyles the map buttons
import './index.css'

// After a release the old page files are gone from the server: reload once to get the new ones.
window.addEventListener('vite:preloadError', () => {
  const key = 'wegotcha_reloaded_at'
  try {
    if (Date.now() - Number(sessionStorage.getItem(key)) < 60_000) return
    sessionStorage.setItem(key, String(Date.now()))
  } catch {
    return // Storage is blocked: without the guard this could reload forever.
  }
  window.location.reload()
})

/** The words must be here before any other file loads, because many labels are built while the files load. */
async function start() {
  if (language() === 'tl') await import('@/lib/tl').then(({ tl }) => setWords(tl)).catch(() => {}) // English if it cannot load
  await import('./boot')
}

void start()
