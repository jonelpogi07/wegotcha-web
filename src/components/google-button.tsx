import { useEffect, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import googleG from '@/assets/google-g.png'
import { useTheme } from '@/context/ThemeContext'
import { GOOGLE_CLIENT_ID, isEmbeddedBrowser, loadGoogle } from '@/lib/google'
import { language } from '@/lib/language'
import { t } from '@/lib/t'
import { cn } from '@/lib/utils'

/** Google's button is 32px tall at this size, so this makes it cover ours. */
const SCALE = 1.7

/**
 * Looks like the app's button. Google only gives a login token through its own button, so that one lies on top, unseen.
 * Gives back a login token that only the server can trust.
 */
export function GoogleButton({ onToken, busy = false }: { onToken: (idToken: string) => void; busy?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const latest = useRef(onToken)
  latest.current = onToken
  const dark = useTheme().resolvedTheme === 'dark'
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const embedded = isEmbeddedBrowser(navigator.userAgent)

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || embedded) return
    let gone = false
    loadGoogle().then(
      (google) => {
        const parent = box.current
        if (gone || !parent) return
        google.initialize({ client_id: GOOGLE_CLIENT_ID, callback: (answer) => answer.credential && latest.current(answer.credential) })
        parent.replaceChildren()
        google.renderButton(parent, {
          type: 'standard',
          text: 'continue_with',
          size: 'medium',
          width: Math.min(Math.ceil((parent.clientWidth || 320) / SCALE), 400),
          locale: language() === 'tl' ? 'fil' : 'en',
        })
        setReady(true)
      },
      () => !gone && setFailed(true),
    )
    return () => {
      gone = true
    }
  }, [embedded])

  if (!GOOGLE_CLIENT_ID) return null
  if (embedded || failed) {
    return (
      <p className="rounded-xl border bg-card px-3 py-2 text-center text-sm text-muted-foreground">
        {embedded ? t('To use Google, open this page in Chrome or Safari.') : t('Google login did not load. Check your internet or use your email.')}
      </p>
    )
  }
  // Google's rules fix these colours, so they do not follow the theme colours.
  return (
    <div
      aria-busy={busy}
      className={cn(
        'relative h-12 w-full overflow-hidden rounded-xl border focus-within:ring-3 focus-within:ring-ring/50',
        dark ? 'border-[#8E918F] bg-[#131314] text-[#E3E3E3]' : 'border-[#747775] bg-white text-[#1F1F1F]',
        (busy || !ready) && 'pointer-events-none opacity-60',
      )}
    >
      <div aria-hidden="true" className="flex h-full items-center justify-center gap-2.5 px-3 text-base font-semibold">
        {busy ? <Loader2 className="size-5 animate-spin" /> : <img src={googleG} alt="" className="size-5" />}
        {t('Continue with Google')}
      </div>
      <div ref={box} className="absolute inset-0 flex items-center justify-center opacity-0" style={{ transform: `scale(${SCALE})` }} />
    </div>
  )
}
