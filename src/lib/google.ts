import { language } from './language.ts'

/** Public, not a secret. Empty hides every Google button. */
export const GOOGLE_CLIENT_ID: string = import.meta.env?.VITE_GOOGLE_CLIENT_ID ?? '876240509620-rg9m4b48p6qc6koo0jqpapk7eh7q91sb.apps.googleusercontent.com'

/** Google refuses to log people in inside the browsers of Messenger, Facebook and similar apps. */
export function isEmbeddedBrowser(userAgent: string): boolean {
  return /FBAN|FBAV|FB_IAB|Instagram|musical_ly|BytedanceWebview|; wv\)/i.test(userAgent)
}

/** public/google-done.html passes Google's answer back on this channel. */
export const GOOGLE_CHANNEL = 'google-login'

/** One tap on the button. Google repeats both values, which proves the answer belongs to this tap. */
export interface GoogleTry {
  state: string
  nonce: string
}

export function newGoogleTry(): GoogleTry {
  return { state: crypto.randomUUID(), nonce: crypto.randomUUID() }
}

/** The return page must be listed under "Authorized redirect URIs" of the client ID in Google Cloud. */
export function googleUrl(attempt: GoogleTry, origin: string): string {
  return 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: origin + '/google-done.html',
    response_type: 'id_token',
    scope: 'openid email profile',
    prompt: 'select_account',
    hl: language() === 'tl' ? 'fil' : 'en',
    ...attempt,
  })
}

/** 'ignore' is an answer to another tap, or a person who said no. */
export function readGoogleAnswer(hash: string, attempt: GoogleTry | null): { idToken: string } | 'ignore' | 'failed' {
  const answer = new URLSearchParams(hash.replace(/^#/, ''))
  if (!attempt || answer.get('state') !== attempt.state) return 'ignore'
  if (answer.get('error') === 'access_denied') return 'ignore'
  const idToken = answer.get('id_token')
  try {
    const body = JSON.parse(atob(idToken!.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return body.nonce === attempt.nonce ? { idToken: idToken! } : 'failed'
  } catch {
    return 'failed'
  }
}
