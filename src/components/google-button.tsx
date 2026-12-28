import { useEffect, useRef, useState } from 'react'
import { useTheme } from '@/context/ThemeContext'
import { GOOGLE_CLIENT_ID, isEmbeddedBrowser, loadGoogle } from '@/lib/google'
import { language } from '@/lib/language'
import { t } from '@/lib/t'

/**
 * Google's own button. Gives back a login token that only the server can trust.
 * It must stay in plain view: Google ignores taps on a button that is see-through or covered.
 */
export function GoogleButton({ onToken }: { onToken: (idToken: string) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const latest = useRef(onToken)
  latest.current = onToken
  const { resolvedTheme } = useTheme()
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
          // The large size shows the person's name and email.
          size: 'medium',
          logo_alignment: 'center',
          theme: resolvedTheme === 'dark' ? 'filled_black' : 'outline',
          width: Math.min(parent.clientWidth || 320, 400),
          locale: language() === 'tl' ? 'fil' : 'en',
        })
      },
      () => !gone && setFailed(true),
    )
    return () => {
      gone = true
    }
  }, [embedded, resolvedTheme])

  if (!GOOGLE_CLIENT_ID) return null
  if (embedded || failed) {
    return (
      <p className="rounded-xl border bg-card px-3 py-2 text-center text-sm text-muted-foreground">
        {embedded ? t('To use Google, open this page in Chrome or Safari.') : t('Google login did not load. Check your internet or use your email.')}
      </p>
    )
  }
  return <div ref={box} className="flex min-h-11 w-full justify-center" />
}
