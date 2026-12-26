import { language } from './language.ts'

/** Public, not a secret. Empty hides every Google button. */
export const GOOGLE_CLIENT_ID: string = import.meta.env?.VITE_GOOGLE_CLIENT_ID ?? '876240509620-rg9m4b48p6qc6koo0jqpapk7eh7q91sb.apps.googleusercontent.com'

/** Google refuses to log people in inside the browsers of Messenger, Facebook and similar apps. */
export function isEmbeddedBrowser(userAgent: string): boolean {
  return /FBAN|FBAV|FB_IAB|Instagram|musical_ly|BytedanceWebview|; wv\)/i.test(userAgent)
}

interface GoogleId {
  initialize(options: { client_id: string; callback: (answer: { credential?: string }) => void }): void
  renderButton(parent: HTMLElement, options: Record<string, string | number>): void
}

let loading: Promise<GoogleId> | null = null

/** Loads Google's own script the first time a Google button is shown. */
export function loadGoogle(): Promise<GoogleId> {
  loading ??= new Promise<GoogleId>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client?hl=' + (language() === 'tl' ? 'fil' : 'en')
    script.async = true
    script.onload = () => {
      const id = (window as unknown as { google?: { accounts?: { id?: GoogleId } } }).google?.accounts?.id
      if (id) resolve(id)
      else reject(new Error('Google did not load'))
    }
    script.onerror = () => {
      script.remove()
      reject(new Error('Google did not load'))
    }
    document.head.appendChild(script)
  }).catch((e) => {
    loading = null
    throw e
  })
  return loading
}
