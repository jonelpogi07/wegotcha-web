import { useEffect, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import googleG from '@/assets/google-g.png'
import { useTheme } from '@/context/ThemeContext'
import { GOOGLE_CHANNEL, GOOGLE_CLIENT_ID, googleUrl, isEmbeddedBrowser, newGoogleTry, readGoogleAnswer, type GoogleTry } from '@/lib/google'
import { t } from '@/lib/t'
import { cn } from '@/lib/utils'

/** Opens Google's account window. Gives back a login token that only the server can trust. */
export function GoogleButton({ onToken, busy = false }: { onToken: (idToken: string) => void; busy?: boolean }) {
  const latest = useRef(onToken)
  latest.current = onToken
  const attempt = useRef<GoogleTry | null>(null)
  const dark = useTheme().resolvedTheme === 'dark'
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const channel = new BroadcastChannel(GOOGLE_CHANNEL)
    channel.onmessage = (message) => {
      const answer = readGoogleAnswer(String(message.data), attempt.current)
      if (answer === 'ignore') return
      attempt.current = null
      if (answer === 'failed') setFailed(true)
      else latest.current(answer.idToken)
    }
    return () => channel.close()
  }, [])

  function open() {
    attempt.current = newGoogleTry()
    setFailed(!window.open(googleUrl(attempt.current, window.location.origin), '_blank', 'popup,width=480,height=640'))
  }

  if (!GOOGLE_CLIENT_ID) return null
  if (isEmbeddedBrowser(navigator.userAgent)) {
    return (
      <p className="rounded-xl border bg-card px-3 py-2 text-center text-sm text-muted-foreground">
        {t('To use Google, open this page in Chrome or Safari.')}
      </p>
    )
  }
  return (
    <div className="flex flex-col gap-2">
      {/* Google's rules fix these colours, so they do not follow the theme colours. */}
      <button
        type="button"
        disabled={busy}
        onClick={open}
        className={cn(
          'flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl border px-3 text-base font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60',
          dark ? 'border-[#8E918F] bg-[#131314] text-[#E3E3E3]' : 'border-[#747775] bg-white text-[#1F1F1F]',
        )}
      >
        {busy ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <img src={googleG} alt="" className="size-5" />}
        {t('Continue with Google')}
      </button>
      {failed ? <p role="alert" className="text-center text-sm text-destructive">{t('Google login did not work. Allow pop-ups and try again, or use your email.')}</p> : null}
    </div>
  )
}
