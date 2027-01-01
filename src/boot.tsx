import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { SWRConfig } from 'swr'
import { registerSW } from 'virtual:pwa-register'
import { Toaster } from '@/components/ui/sonner'
import { ConfirmHost } from '@/components/confirm-host'
import { DoneHost } from '@/components/done'
import { ThemeProvider } from '@/context/ThemeContext'
import { AccentProvider } from '@/context/AccentContext'
import { AuthProvider } from '@/lib/auth'
import { createPersistentCache } from '@/lib/swr-cache'
import { watchForCrashes } from '@/lib/crash-report'
import { reloadForUpdate } from '@/lib/session'
import { App } from './App'

// Seeded synchronously from localStorage so cached browse feeds paint on first render.
const swrCache = createPersistentCache()

watchForCrashes()

let refreshing = false
let touched = false
let updateReady = false
let hiddenAt = Date.now()
for (const event of ['pointerdown', 'keydown']) window.addEventListener(event, () => (touched = true), { capture: true, once: true })

/** A reload erases what someone is typing, so a new version waits for a safe moment. */
function reloadWhenSafe(awayMs = 0) {
  updateReady = true
  if (refreshing || !reloadForUpdate(touched, awayMs)) return
  refreshing = true
  window.location.reload()
}

registerSW({ immediate: true, onNeedReload: () => reloadWhenSafe() })

// Periodic update check when the app regains focus
if ('serviceWorker' in navigator) {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now()
    else {
      if (updateReady) reloadWhenSafe(Date.now() - hiddenAt)
      navigator.serviceWorker.ready.then((registration) => {
        registration.update()
      })
    }
  })
}

// A new version took over from an older one. The very first visit has no older one.
if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
  navigator.serviceWorker.addEventListener('controllerchange', () => reloadWhenSafe())
}

// Capture PWA install prompt globally so it isn't missed before visiting Profile
window.addEventListener('beforeinstallprompt', (e: any) => {
  e.preventDefault()
  ;(window as any).__deferredInstallPrompt = e
})

window.addEventListener('appinstalled', () => {
  ;(window as any).__deferredInstallPrompt = null
})
// Long-press on links/images opens the browser's link menu (copy link, reading list); keep the app feeling native.
document.addEventListener('contextmenu', (e) => {
  if ((e.target as Element | null)?.closest?.('a, img')) e.preventDefault()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <AccentProvider>
        <SWRConfig value={{ revalidateOnFocus: false, provider: () => swrCache }}>
          <AuthProvider>
            <App />
            <Toaster position="top-center" />
            <ConfirmHost />
            <DoneHost />
          </AuthProvider>
        </SWRConfig>
      </AccentProvider>
    </ThemeProvider>
  </StrictMode>,
)
