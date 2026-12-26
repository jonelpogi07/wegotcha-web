const sent = new Set<string>()
const NOT_OURS = /ResizeObserver loop|Script error|Failed to fetch|Load failed|NetworkError|dynamically imported module|extension:\/\//i

/** Only real mistakes in our code: a refused or lost request is already shown to the person. */
export function worthSending(error: unknown): error is Error {
  return error instanceof Error && ['TypeError', 'ReferenceError', 'RangeError', 'SyntaxError', 'Error', 'NotFoundError'].includes(error.name)
    && !('status' in error) && !('response' in error) && !NOT_OURS.test(`${error.message} ${error.stack ?? ''}`)
}

/** Tells the admin what broke. Each problem once per visit, and a failed send is dropped so it can never report itself. */
export function reportCrash(error: unknown) {
  if (!import.meta.env.PROD || !worthSending(error)) return
  const message = `${error.name}: ${error.message}`.slice(0, 1000)
  if (sent.has(message) || sent.size >= 5) return
  sent.add(message)
  const base = import.meta.env.VITE_API_BASE_URL ?? 'https://wegotcha-backend.onrender.com/api/v1'
  void fetch(`${base}/crash-reports`, {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ source: 'WEB', place: location.pathname.slice(0, 200), message, stack: (error.stack ?? '').slice(0, 4000) }),
  }).catch(() => {})
}

export function watchForCrashes() {
  window.addEventListener('error', (event) => reportCrash(event.error))
  window.addEventListener('unhandledrejection', (event) => reportCrash(event.reason))
}
