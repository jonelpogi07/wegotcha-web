export const READ_TIMEOUT = 15_000

/** Logged in, but the profile cannot load yet: no internet, or the server is still starting. A real refusal (4xx) is not this. */
export function stillConnecting(token: string | null, user: unknown, error: unknown): boolean {
  if (!token || user || !error) return false
  const status = (error as { status?: number }).status ?? 0
  return status < 400 || status >= 500 || status === 408 || status === 429
}

/** A save may still finish on a slow server after the wait ends, and trying again would save it twice. So saves wait longer. */
export function requestTimeout(method: string | undefined, timeout: number | undefined): number | undefined {
  return timeout === READ_TIMEOUT && (method ?? 'get').toLowerCase() !== 'get' ? 60_000 : timeout
}

/** Where to go after login. Only a path of this website, so a prepared link cannot send someone elsewhere. */
export function safeRedirect(path: string | null): string {
  return path && /^\/(?![/\\])/.test(path) ? path : '/explore'
}

/** A new version may load right away on an untouched page. Later it waits until the person has been away for a while. */
export function reloadForUpdate(touched: boolean, awayMs: number): boolean {
  return !touched || awayMs > 30 * 60_000
}
