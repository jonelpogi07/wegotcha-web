import { forgetLandmarks } from '@/lib/landmark-store'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useSyncExternalStore, type ReactNode } from 'react'
import useSWR, { useSWRConfig } from 'swr'
import { resyncPushSubscription, unsubscribeFromPush } from '@/lib/push'
import { toast } from 'sonner'
import { isPublicFeedKey } from '@/lib/swr-cache'
import { t } from '@/lib/t'
import { stillConnecting } from '@/lib/session'
import { api } from '@/services/api'
import { AUTH_CHANGED_EVENT, tokenStorage } from '@/services/token'
import type { AuthResponse, UserDTO } from '@/types'

interface AuthContextValue {
  user: UserDTO | null
  isLoading: boolean
  /** The profile did not load yet and is tried again every few seconds; the login is kept. */
  isConnecting: boolean
  isAuthenticated: boolean
  signIn: (response: AuthResponse) => Promise<void>
  signOut: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function subscribe(callback: () => void) {
  window.addEventListener(AUTH_CHANGED_EVENT, callback)
  window.addEventListener('storage', callback)
  return () => {
    window.removeEventListener(AUTH_CHANGED_EVENT, callback)
    window.removeEventListener('storage', callback)
  }
}

export const ME_KEY = '/users/me'

export function AuthProvider({ children }: { children: ReactNode }) {
  const token = useSyncExternalStore(subscribe, tokenStorage.get)
  const { mutate, cache } = useSWRConfig()
  const { data: user, isLoading, error } = useSWR(token ? [ME_KEY, token] : null, () => api.users.me(), {
    onErrorRetry: (e, _key, _config, revalidate, options) => {
      if (stillConnecting(token, null, e)) setTimeout(() => void revalidate(options), 5000)
    },
  })
  const isConnecting = stillConnecting(token, user, error)

  const signIn = useCallback(
    async (response: AuthResponse) => {
      tokenStorage.set(response.accessToken)
      await mutate([ME_KEY, response.accessToken], response.user, { revalidate: false })
      // /users/me carries the home pin; the auth response does not, so fetch it once.
      void mutate([ME_KEY, response.accessToken])
    },
    [mutate],
  )

  // User-scoped entries are memory-only; public browse feeds stay cached for instant loads.
  const clearPrivateCache = useCallback(() => {
    void mutate((key: string) => !isPublicFeedKey(key), undefined, { revalidate: false })
    // SWR's filter mutate skips `$inf$` (useSWRInfinite) keys, so clear those explicitly.
    for (const key of Array.from(cache.keys())) {
      if (key.startsWith('$inf$')) void mutate(key, undefined, { revalidate: false })
    }
  }, [mutate, cache])

  const signOut = useCallback(() => {
    // Only an explicit sign-out drops this device's push subscription (a 401/expiry keeps it). Capture the
    // token first so the server DELETE runs as the departing user.
    const departingToken = tokenStorage.get()
    tokenStorage.clear()
    forgetLandmarks()
    clearPrivateCache()
    void unsubscribeFromPush(departingToken)
  }, [clearPrivateCache])

  // Drop user data on sign-out, session expiry or an account switch (token change).
  const previousToken = useRef(token)
  useEffect(() => {
    if (previousToken.current === token) return
    if (previousToken.current) clearPrivateCache()
    void mutate(isPublicFeedKey) // distances belong to the person looking
    previousToken.current = token
  }, [token, clearPrivateCache, mutate])

  // A session started: point this browser's existing push subscription (if any) at the signed-in user.
  const userId = token ? user?.id : undefined
  useEffect(() => {
    if (userId != null) void resyncPushSubscription()
  }, [token, userId])

  useEffect(() => {
    if (!isConnecting) return
    toast.loading(t('Connecting to wegotcha'), { id: 'connecting', description: t('This can take a minute. You are still logged in.') })
    return () => void toast.dismiss('connecting')
  }, [isConnecting])

  const value = useMemo<AuthContextValue>(
    () => ({
      user: token ? (user ?? null) : null,
      isLoading: Boolean(token) && (isLoading || isConnecting),
      isConnecting,
      isAuthenticated: Boolean(token && user),
      signIn,
      signOut,
    }),
    [token, user, isLoading, isConnecting, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
