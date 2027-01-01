const TOKEN_KEY = 'wegotcha:access-token'
// JWT storage is intentionally explicit for SPA auth; XSS risk is mitigated by CSP and never storing secrets beyond the short-lived token.

export const AUTH_CHANGED_EVENT = 'wegotcha:auth-changed'

export const tokenStorage = {
  get(): string | null {
    return localStorage.getItem(TOKEN_KEY)
  },
  set(token: string) {
    localStorage.setItem(TOKEN_KEY, token)
    window.dispatchEvent(new Event(AUTH_CHANGED_EVENT))
  },
  /** A 401 ends the session only if it was for the current token: a late reply to an old one must not. */
  expire(authorization: unknown): boolean {
    const token = this.get()
    if (!token || authorization !== `Bearer ${token}`) return false
    this.clear()
    return true
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY)
    window.dispatchEvent(new Event(AUTH_CHANGED_EVENT))
  },
}

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}
