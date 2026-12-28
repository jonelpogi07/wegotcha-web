import { language } from './language.ts'

/** Public, not a secret. Empty hides every Google button. */
export const GOOGLE_CLIENT_ID: string = import.meta.env?.VITE_GOOGLE_CLIENT_ID ?? '876240509620-rg9m4b48p6qc6koo0jqpapk7eh7q91sb.apps.googleusercontent.com'

/** Google refuses to log people in inside the browsers of Messenger, Facebook and similar apps. */
export function isEmbeddedBrowser(userAgent: string): boolean {
  return /FBAN|FBAV|FB_IAB|Instagram|musical_ly|BytedanceWebview|; wv\)/i.test(userAgent)
}

/** Kept in this tab only. public/google-done.html reads the first and writes the second. */
const TRY_KEY = 'google-try'
const ANSWER_KEY = 'google-answer'

/** One tap on the button. Google repeats both values, which proves the answer belongs to this tap. */
export interface GoogleTry {
  state: string
  nonce: string
}

/** Leaves for Google in the same tab: a second tab did not always close by itself on phones. */
export function goToGoogle() {
  const attempt = { state: crypto.randomUUID(), nonce: crypto.randomUUID() }
  sessionStorage.removeItem(ANSWER_KEY)
  sessionStorage.setItem(TRY_KEY, JSON.stringify({ ...attempt, back: window.location.pathname + window.location.search }))
  window.location.assign(googleUrl(attempt, window.location.origin))
}

/** True when this page was opened by coming back from Google. */
export function hasGoogleAnswer(): boolean {
  return sessionStorage.getItem(ANSWER_KEY) !== null
}

/** Gives Google's answer once. */
export function takeGoogleAnswer(): ReturnType<typeof readGoogleAnswer> {
  const answer = sessionStorage.getItem(ANSWER_KEY)
  if (answer === null) return 'ignore'
  const attempt = JSON.parse(sessionStorage.getItem(TRY_KEY) ?? 'null') as GoogleTry | null
  sessionStorage.removeItem(ANSWER_KEY)
  sessionStorage.removeItem(TRY_KEY)
  return readGoogleAnswer(answer, attempt)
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
    state: attempt.state,
    nonce: attempt.nonce,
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
