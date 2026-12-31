import type { EarningsEntry, EarningsPeriod, WorkKind } from '@/lib/earnings'
import type { ArrivalKind } from '@/lib/arrival-code'
import type { BusinessKind } from '@/lib/staff'
import useSWR, { unstable_serialize, useSWRConfig, type Key, type SWRConfiguration } from 'swr'
import useSWRInfinite, { unstable_serialize as serializeInfinite } from 'swr/infinite'
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/lib/auth'
import { hasPushSubscription } from '@/lib/push'
import { isPublicFeedKey } from '@/lib/swr-cache'
import { mergeChat, pollFrom } from '@/lib/chat-poll'
import { allPages } from '@/lib/paging'
import { dedupeById } from '@/lib/wallet-history'
import { api } from '@/services/api'
import { AUTH_CHANGED_EVENT } from '@/services/token'
import type {
  CatalogSearchParams,
  Page,
  ChatMessageDTO,
  NotificationDTO,
  WalletTransactionDTO,
  JobSearchParams,
  PropertySearchParams,
  StayStatus,
  SearchNearbyGigstersRequest,
} from '@/types'

const CHAT_UPDATE_EVENT = 'wegotcha:chat-update'

/** Open-chat poll: pushes already trigger an instant refetch, so polling is only the safety net. */
const CHAT_POLL_MS = 3_000
const CHAT_POLL_WITH_PUSH_MS = 10_000

/** Background polling cadence for live gig/application views. Never runs while hidden. */
const LIVE_REFRESH_INTERVAL = 25_000
// Never 0 while hidden: SWR would end the polling for good. It skips the request itself.
const liveRefreshInterval = () => LIVE_REFRESH_INTERVAL

/**
 * Exponential backoff for live views, pausing entirely while the tab is hidden.
 * On return, useVisibilityRevalidate resumes immediately.
 */
const retryWhenVisible: SWRConfiguration['onErrorRetry'] = (_error, _key, _config, revalidate, options) => {
  if (document.hidden) return
  setTimeout(() => void revalidate(options), Math.min(30_000, 1_000 * 2 ** options.retryCount))
}

/**
 * Freshness window for public browse feeds. A feed remounted inside it (tab switch)
 * reuses the cached page with no request. mutate() deletes SWR's in-flight marker,
 * so pull-to-refresh and post-mutation refreshes still force a fetch.
 */
const BROWSE_FRESH_FOR = 45_000

export function useRefreshFeeds() {
  const { mutate } = useSWRConfig()
  return useCallback(() => mutate((key) => isPublicFeedKey(key)), [mutate])
}

export function useBrowseRevalidate() {
  const { mutate } = useSWRConfig()
  useEffect(() => {
    let lastRun = 0
    const maybeRevalidate = () => {
      if (document.hidden) return
      if (Date.now() - lastRun < BROWSE_FRESH_FOR) return
      lastRun = Date.now()
      void mutate((key) => isPublicFeedKey(key))
    }
    document.addEventListener('visibilitychange', maybeRevalidate)
    window.addEventListener('focus', maybeRevalidate)
    return () => {
      document.removeEventListener('visibilitychange', maybeRevalidate)
      window.removeEventListener('focus', maybeRevalidate)
    }
  }, [mutate])
}

/** Immediately revalidate a key when the tab becomes visible again (e.g. returning from another window). */
function useVisibilityRevalidate(key: Key) {
  const { mutate } = useSWRConfig()
  useEffect(() => {
    if (key == null) return
    const onVisible = () => {
      if (!document.hidden) void mutate(key)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [key, mutate])
}

export function useJobSearch(params: JobSearchParams | null, options: { keepPreviousData?: boolean } = {}) {
  const full: JobSearchParams | null = params ? { ...params, size: 50 } : null
  return useSWR(full ? ['/jobs', full] : null, () => api.jobs.search(full!), {
    keepPreviousData: options.keepPreviousData ?? true,
    dedupingInterval: BROWSE_FRESH_FOR,
  })
}

export function useJob(id: number) {
  return useSWR(Number.isFinite(id) ? ['/jobs/:id', id] : null, () => api.jobs.getById(id), {
    refreshInterval: (job) => (job?.status === 'COMPLETED' || job?.status === 'CANCELLED' ? 0 : liveRefreshInterval()),
  })
}

const TERMINAL_ORDER_STATUSES = new Set(['DELIVERED', 'REJECTED_BY_MERCHANT', 'CANCELLED', 'EXPIRED'])
const ORDER_REFRESH_MS = 15_000
/** Poll an order every 15 s until it reaches a terminal status; never while the tab is hidden. */
const orderRefreshInterval = (order?: { status: string }) =>
  order && TERMINAL_ORDER_STATUSES.has(order.status) ? 0 : ORDER_REFRESH_MS

const liveOrderOptions = { refreshInterval: liveRefreshInterval, onErrorRetry: retryWhenVisible }

export function useMerchantOrder(id: number | null | undefined) {
  const { isAuthenticated } = useAuth()
  const key = isAuthenticated && id != null && Number.isFinite(id) ? ['/merchant-orders/:id', id] : null
  useVisibilityRevalidate(key)
  return useSWR(key, () => api.merchantOrders.get(id!), {
    refreshInterval: orderRefreshInterval,
    revalidateOnFocus: true,
    onErrorRetry: retryWhenVisible,
  })
}

/** Road line + ETA for an order with a rider; a failed request just leaves the map as it was. */
export function useOrderRoute(id: number | null | undefined, enabled: boolean) {
  const { isAuthenticated } = useAuth()
  const key = enabled && isAuthenticated && id != null && Number.isFinite(id) ? ['/merchant-orders/:id/route', id] : null
  useVisibilityRevalidate(key)
  return useSWR(key, () => api.merchantOrders.route(id!), {
    refreshInterval: () => orderRefreshInterval(),
    revalidateOnFocus: true,
    onErrorRetry: retryWhenVisible,
  })
}

/** The caller's own delivery orders. */
export function useMyRiderOrders() {
  const { isAuthenticated } = useAuth()
  const key = isAuthenticated ? '/rider-orders/mine' : null
  useVisibilityRevalidate(key)
  return useSWR(
    key,
    async () => {
      const delivery = await api.merchantOrders.mine()
      return { delivery: delivery.content }
    },
    { ...liveOrderOptions, revalidateOnFocus: true },
  )
}

/** Orders for the caller's own store. Pass false for non-merchants. */
/** Saved stores, services and stays, newest first. */
export function useInvites() {
  const { isAuthenticated, user } = useAuth()
  return useSWR(isAuthenticated && user?.role !== 'ADMIN' ? '/invites' : null, () => api.invites.mine())
}

/** Places saved besides home. */
export function useSavedPins() {
  const { isAuthenticated, user } = useAuth()
  return useSWR(isAuthenticated && user?.role !== 'ADMIN' ? '/users/me/pins' : null, () => api.savedPins.list())
}

export function useFavorites() {
  const { isAuthenticated, user } = useAuth()
  return useSWR(isAuthenticated && user?.role !== 'ADMIN' ? '/favorites' : null, () => api.favorites.list())
}

export function useWorkplaces() {
  const { isAuthenticated, user } = useAuth()
  return useSWR(isAuthenticated && user?.role !== 'ADMIN' ? '/staff/mine' : null, () => api.staff.mine())
}

export function useStaff(kind: BusinessKind, id: number) {
  return useSWR(['/staff', kind, id], () => api.staff.list(kind, id))
}

export function useStaffActions(kind: BusinessKind, id: number) {
  return useSWR(['/staff/actions', kind, id], () => api.staff.actions(kind, id))
}

/** The caller's own store, or the store they are staff of when merchantId is given. */
export function useStoreOrders(enabled = true, merchantId?: number) {
  const { isAuthenticated } = useAuth()
  const key = isAuthenticated && enabled ? merchantId ? ['/merchant-orders/store', merchantId] : '/merchant-orders/store' : null
  useVisibilityRevalidate(key)
  return useSWR(key, () => api.merchantOrders.store(0, 20, merchantId), { ...liveOrderOptions, revalidateOnFocus: true })
}

export function useDeliveryQuote(from: { lat: number; lng: number } | null, to: { lat: number; lng: number } | null) {
  const { isAuthenticated } = useAuth()
  const key = isAuthenticated && from && to ? ['/rider-orders/quote', from.lat, from.lng, to.lat, to.lng] : null
  return useSWR(key, () => api.riderOrders.quote(from!, to!), { keepPreviousData: true, shouldRetryOnError: false })
}

export function useCodStatus(total: number) {
  const { isAuthenticated } = useAuth()
  return useSWR(isAuthenticated ? ['/rider-orders/cod-status', total] : null, () => api.riderOrders.codStatus(total), {
    keepPreviousData: true,
    shouldRetryOnError: false,
  })
}

/** 404 (no application yet) surfaces as an error. */
/** Phone verification; an admin texts the code by hand, so this is checked again on focus. */
export function usePhoneCheck() {
  const { isAuthenticated, user } = useAuth()
  const key = isAuthenticated && user?.role !== 'ADMIN' ? '/phone-check' : null
  return useSWR(key, () => api.phoneCheck.mine(), {
    // Waiting for an admin to text the code: show the code box as soon as it is sent.
    refreshInterval: (data) => data?.status === 'REQUESTED' ? 5_000 : 0,
    revalidateOnFocus: true,
  })
}

/** The person's own ID check; status is NONE before they send anything. */
export function useMyIdCheck() {
  const { isAuthenticated, user } = useAuth()
  const key = isAuthenticated && user?.role !== 'ADMIN' ? '/id-check' : null
  return useSWR(key, () => api.idCheck.mine(), {
    refreshInterval: (data) => data?.status === 'PENDING' ? liveRefreshInterval() : 0,
    revalidateOnFocus: true,
  })
}

export function useMyPartnerRider() {
  const { isAuthenticated, user } = useAuth()
  const key = isAuthenticated && user?.role !== 'ADMIN' ? '/partner-riders/me' : null
  return useSWR(key, () => api.partnerRiders.mine(), { shouldRetryOnError: false, revalidateOnFocus: true })
}

/** Every open delivery (no distance limit). Coordinates only sort it nearest first, so null until known is fine. */
export function useAvailableRiderJobs(enabled: boolean, lat: number | null, lng: number | null) {
  const { isAuthenticated } = useAuth()
  const key = isAuthenticated && enabled ? ['/rider/jobs/available', lat?.toFixed(3) ?? null, lng?.toFixed(3) ?? null] : null
  useVisibilityRevalidate(key)
  return useSWR(key, () => api.riderJobs.available(lat ?? undefined, lng ?? undefined), { ...liveOrderOptions, revalidateOnFocus: true })
}

export function useActiveRiderJobs(enabled = true) {
  const { isAuthenticated } = useAuth()
  const key = isAuthenticated && enabled ? '/rider/jobs/active' : null
  useVisibilityRevalidate(key)
  return useSWR(key, () => api.riderJobs.active(), { ...liveOrderOptions, revalidateOnFocus: true })
}

const LEDGER_PAGE_SIZE = 20

export function useEarnings(period: EarningsPeriod) {
  const { isAuthenticated } = useAuth()
  return useSWR(isAuthenticated ? ['/earnings', period] : null, () => api.earnings.summary(period))
}

export function useSchedule() {
  const { isAuthenticated } = useAuth()
  return useSWR(isAuthenticated ? '/earnings/schedule' : null, () => api.earnings.schedule(), { revalidateOnFocus: true })
}

/** Finished and cancelled work, one page per "Load more". */
export function useLedger(period: EarningsPeriod, kind: WorkKind | null) {
  const { isAuthenticated } = useAuth()
  const { data, size, setSize, ...swr } = useSWRInfinite<Page<EarningsEntry>>(
    (page, prev) => (!isAuthenticated || (prev && prev.content.length < LEDGER_PAGE_SIZE) ? null : ['/earnings/ledger', period, kind, page]),
    ([, , , page]) => api.earnings.ledger({ ...period, kind: kind ?? undefined, page: page as number, size: LEDGER_PAGE_SIZE }),
    { revalidateFirstPage: true },
  )
  return {
    ...swr,
    // Paging by offset can repeat a row when new work ends between pages.
    entries: [...new Map((data?.flatMap((p) => p.content) ?? []).map((e) => [e.kind + e.id, e])).values()],
    hasMore: data?.at(-1)?.content.length === LEDGER_PAGE_SIZE,
    loadMore: () => void setSize((data?.length ?? 0) + 1),
    isLoadingMore: data != null && size > data.length && swr.isValidating,
  }
}

export function useMerchants(params: CatalogSearchParams | null, options: { keepPreviousData?: boolean } = {}) {
  return useSWR(params ? ['/merchants', params] : null, () => api.merchants.search(params!), {
    keepPreviousData: options.keepPreviousData ?? true,
    dedupingInterval: BROWSE_FRESH_FOR,
  })
}

export function useMerchant(id: number) {
  return useSWR(Number.isFinite(id) ? ['/merchants/:id', id] : null, () => api.merchants.getById(id))
}

export function useMyMerchant() {
  const { isAuthenticated, user } = useAuth()
  const key = isAuthenticated && user?.role !== 'ADMIN' ? '/merchants/me' : null
  return useSWR(key, () => api.merchants.mine(), {
    revalidateOnFocus: false,
    dedupingInterval: 30_000,
  })
}

export function useServiceProviders(params: CatalogSearchParams | null, options: { keepPreviousData?: boolean } = {}) {
  return useSWR(params ? ['/service-providers', params] : null, () => api.serviceProviders.search(params!), {
    keepPreviousData: options.keepPreviousData ?? true,
    dedupingInterval: BROWSE_FRESH_FOR,
  })
}

export function useServiceProvider(id: number | null) {
  return useSWR(id != null && Number.isFinite(id) ? ['/service-providers/:id', id] : null, () => api.serviceProviders.getById(id!))
}

export function useMyServiceProvider() {
  const { isAuthenticated, user } = useAuth()
  const key = isAuthenticated && user?.role !== 'ADMIN' ? '/service-providers/me' : null
  return useSWR(key, () => api.serviceProviders.mine(), {
    revalidateOnFocus: false,
    dedupingInterval: 30_000,
  })
}

export function useProperties(params: PropertySearchParams | null, options: { keepPreviousData?: boolean } = {}) {
  return useSWR(params ? ['/properties', params] : null, () => api.properties.search(params!), {
    keepPreviousData: options.keepPreviousData ?? true,
    dedupingInterval: BROWSE_FRESH_FOR,
  })
}

export function useProperty(id: number | null, dates?: { checkIn?: string; checkOut?: string }) {
  return useSWR(
    id != null && Number.isFinite(id) ? ['/properties/:id', id, dates ?? null] : null,
    () => api.properties.getById(id!, dates),
    { keepPreviousData: true },
  )
}

export function useMyProperties() {
  const { isAuthenticated, user } = useAuth()
  const key = isAuthenticated && user?.role !== 'ADMIN' ? '/properties/mine' : null
  return useSWR(key, () => api.properties.mine(), {
    revalidateOnFocus: false,
    dedupingInterval: 30_000,
  })
}

export function useMyStays({ propertyId, ...params }: { role?: 'guest' | 'owner'; status?: StayStatus; propertyId?: number } = {}) {
  const { isAuthenticated, user } = useAuth()
  const key = isAuthenticated && user?.role !== 'ADMIN' ? propertyId ? ['/stays/property/:id', propertyId] : ['/stays/mine', params] : null
  return useSWR(key, () => propertyId ? api.stays.forProperty(propertyId) : api.stays.mine(params), {
    revalidateOnFocus: true,
  })
}

export function useStay(id: number | null) {
  return useSWR(id != null && Number.isFinite(id) ? ['/stays/:id', id] : null, () => api.stays.getById(id!))
}

export function useMyGigsterServices() {
  const { isAuthenticated } = useAuth()
  const key = isAuthenticated ? '/users/me/gigster-services' : null
  return useSWR(key, () => api.users.myGigsterServices(), {
    revalidateOnFocus: false,
    dedupingInterval: 30_000,
  })
}

export function useGigster(id: number) {
  return useSWR(Number.isFinite(id) ? ['/jobs/gigsters/:id', id] : null, () => api.gigsters.getById(id))
}

/** Nearby gigsters discoverable from the caller's current location (backend-backed). */
export function useNearbyGigsters(req: SearchNearbyGigstersRequest | null) {
  return useSWR(req ? ['/jobs/search-nearby-gigsters', req] : null, async () => {
    const all = await allPages(async (page) => {
      const { gigsters: content, count } = await api.jobs.searchNearbyGigsters({ ...req!, page })
      return { content, count }
    })
    return { gigsters: all.content, count: all.count }
  }, {
    dedupingInterval: BROWSE_FRESH_FOR,
  })
}

export function useMyJobs() {
  const { isAuthenticated } = useAuth()
  const key = isAuthenticated ? '/jobs/mine' : null
  useVisibilityRevalidate(key)
  return useSWR(key, () => allPages(api.jobs.mine), {
    refreshInterval: liveRefreshInterval,
    revalidateOnFocus: true,
    onErrorRetry: retryWhenVisible,
  })
}

export function useJobApplications(jobId: number, enabled: boolean) {
  const key = enabled ? ['/jobs/:id/applications', jobId] : null
  useVisibilityRevalidate(key)
  return useSWR(key, () => allPages((page, size) => api.jobs.applications(jobId, page, size)), {
    refreshInterval: liveRefreshInterval,
    revalidateOnFocus: true,
    onErrorRetry: retryWhenVisible,
  })
}

export function useMyApplications() {
  const { isAuthenticated, user } = useAuth()
  // Admins are not marketplace users; the API refuses them.
  const key = isAuthenticated && user?.role !== 'ADMIN' ? '/applications/mine' : null
  useVisibilityRevalidate(key)
  return useSWR(key, () => allPages(api.applications.mine), {
    refreshInterval: liveRefreshInterval,
    revalidateOnFocus: true,
    onErrorRetry: retryWhenVisible,
  })
}

/** One provider's bookings, for the staff who answer them. */
export function useProviderBookings(providerId: number | null) {
  const key = providerId ? ['/applications/provider/:id', providerId] : null
  useVisibilityRevalidate(key)
  return useSWR(key, () => api.applications.forProvider(providerId!), {
    refreshInterval: liveRefreshInterval,
    revalidateOnFocus: true,
    onErrorRetry: retryWhenVisible,
  })
}

export function useUserReviews(userId: number | undefined) {
  return useSWR(userId ? ['/users/:id/reviews', userId] : null, () => api.users.reviews(userId!))
}

/** The review I wrote for this job (null until I rate it). */
export function useMyJobReview(jobId: number | undefined) {
  return useSWR(jobId ? ['/jobs/:id/reviews/mine', jobId] : null, () => api.jobs.myReview(jobId!))
}

export const CHAT_THREADS_KEY = '/chat/threads'

/** Inbox list. Polls so new messages and unread counts stay live. */
export function useChatThreads(options?: { refreshInterval?: number }) {
  const { isAuthenticated } = useAuth()
  const { mutate } = useSWRConfig()
  const baseInterval = options?.refreshInterval ?? 15_000

  useEffect(() => {
    if (!isAuthenticated) return
    const handler = () => void mutate(CHAT_THREADS_KEY)
    window.addEventListener(CHAT_UPDATE_EVENT, handler)
    const onFocus = () => void mutate(CHAT_THREADS_KEY)
    const onVisibility = () => { if (!document.hidden) void mutate(CHAT_THREADS_KEY) }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener(CHAT_UPDATE_EVENT, handler)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [isAuthenticated, mutate])

  const { user } = useAuth()
  return useSWR(isAuthenticated && user?.role !== 'ADMIN' ? CHAT_THREADS_KEY : null, () => api.chat.threads(), {
    refreshInterval: baseInterval,
    revalidateOnFocus: true,
  })
}

/** One thread by id; unlike the Inbox list it also returns closed threads. */
export function useChatThread(threadId: number | null) {
  return useSWR(threadId ? ['/chat/threads/:id', threadId] : null, () => api.chat.thread(threadId!))
}

/**
 * The service worker posts `wegotcha:push` to open tabs when a web push arrives. Refetch now rather than
 * waiting for the next poll; polling stays as the safety net when pushes are dropped.
 */
/** Order keys refreshed the moment an order push arrives or the tab becomes visible again. */
const ORDER_KEY_ROOTS = new Set([
  '/merchant-orders/:id',
  '/merchant-orders/:id/route',
  '/merchant-orders/store',
  '/rider-orders/mine',
  '/rider/jobs/active',
  '/rider/jobs/available',
  '/earnings',
])

/** SWR serialises array keys as `@"/merchant-orders/:id",#id:31`. */
function orderKeyRoot(key: unknown): string {
  if (Array.isArray(key)) return orderKeyRoot(key[0])
  if (typeof key !== 'string') return ''
  if (key.startsWith('/')) return key
  const quoted = key.match(/^@("(?:[^"\\]|\\.)*")/)
  if (!quoted) return ''
  try {
    const root = JSON.parse(quoted[1])
    return typeof root === 'string' ? root : ''
  } catch {
    return ''
  }
}

function isOrderKey(key: unknown): boolean {
  return ORDER_KEY_ROOTS.has(orderKeyRoot(key))
}

export function usePushRefresh() {
  const { mutate } = useSWRConfig()
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    const onMessage = (e: MessageEvent) => {
      if (e.data?.type !== 'wegotcha:push') return
      if (e.data.kind === 'chat') window.dispatchEvent(new CustomEvent(CHAT_UPDATE_EVENT))
      void mutate((key) => isOrderKey(key))
      void mutate(NOTIFICATIONS_UNREAD_KEY)
      void mutate(serializeInfinite(notificationsKey))
    }
    navigator.serviceWorker.addEventListener('message', onMessage)
    return () => navigator.serviceWorker.removeEventListener('message', onMessage)
  }, [mutate])
}

export const NOTIFICATIONS_UNREAD_KEY = '/notifications/unread-count'
const NOTIFICATIONS_PAGE_SIZE = 20 // matches the size api.notifications.list requests
const notificationsKey = (page: number) => ['/notifications', page]

/** Alerts badge. Polls like useChatThreads; off for admins and logged-out users. */
export function useUnreadNotificationCount(options?: { refreshInterval?: number }) {
  const { isAuthenticated, user } = useAuth()
  const key = isAuthenticated && user?.role !== 'ADMIN' ? NOTIFICATIONS_UNREAD_KEY : null
  const baseInterval = options?.refreshInterval ?? 15_000
  useVisibilityRevalidate(key)
  return useSWR(key, () => api.notifications.unreadCount(), {
    refreshInterval: baseInterval,
    revalidateOnFocus: true,
  })
}

/** Notifications list, newest first, one page per "Load more". */
export function useNotifications() {
  const { isAuthenticated, user } = useAuth()
  const enabled = isAuthenticated && user?.role !== 'ADMIN'
  useVisibilityRevalidate(enabled ? serializeInfinite(notificationsKey) : null)
  const swr = useSWRInfinite<Page<NotificationDTO>>(
    // The backend serialises Page VIA_DTO (no top-level `last`), so a short page marks the end.
    (page, prev) => (!enabled || (prev && prev.content.length < NOTIFICATIONS_PAGE_SIZE) ? null : notificationsKey(page)),
    ([, page]) => api.notifications.list(page as number),
    { revalidateAll: true, revalidateOnFocus: true },
  )
  const { data, size, setSize } = swr
  const last = data?.[data.length - 1]
  return {
    ...swr,
    notifications: data?.flatMap((p) => p.content) ?? [],
    hasMore: last != null && last.content.length === NOTIFICATIONS_PAGE_SIZE,
    loadMore: () => void setSize((n) => n + 1),
    isLoadingMore: data != null && size > data.length,
  }
}

/**
 * Conversation messages. Polls incrementally with `afterId` so a long thread is not
 * re-downloaded on every tick, and appends only what is new.
 */
export function useChatMessages(threadId: number | null) {
  const me = useAuth().user?.id
  const { mutate, cache } = useSWRConfig()
  const key = threadId ? ['/chat/threads/:id/messages', threadId] : null

  const [pushOn, setPushOn] = useState(false)
  useEffect(() => {
    const check = () => void hasPushSubscription().then(setPushOn)
    check()
    window.addEventListener(AUTH_CHANGED_EVENT, check)
    return () => window.removeEventListener(AUTH_CHANGED_EVENT, check)
  }, [])

  useEffect(() => {
    if (!threadId) return
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail
      // Push events carry no thread id; the incremental afterId fetch makes a spare refetch cheap.
      if (detail?.applicationId == null || detail.applicationId === threadId) {
        void mutate(key)
      }
    }
    window.addEventListener(CHAT_UPDATE_EVENT, handler)
    const onVisibility = () => { if (!document.hidden) void mutate(key) }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener(CHAT_UPDATE_EVENT, handler)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [threadId, mutate])

  return useSWR(
    key,
    async () => {
      const cached = (key ? cache.get(unstable_serialize(key))?.data : undefined) as ChatMessageDTO[] | undefined
      const lastId = cached?.length ? cached[cached.length - 1].id : undefined
      const fresh = await api.chat.messages(threadId!, pollFrom(cached ?? [], lastId, me))
      return cached?.length ? mergeChat(cached, fresh) : fresh
    },
    {
      refreshInterval: pushOn ? CHAT_POLL_WITH_PUSH_MS : CHAT_POLL_MS,
      revalidateOnFocus: true,
    },
  )
}

/** The code this side shows. Asks again while it is open, so a used code (409) closes the screen. */
export function useArrivalCode(kind: ArrivalKind, id: number, open: boolean) {
  return useSWR(open ? `/arrival-codes/${kind}/${id}` : null, () => api.arrivalCodes.show(kind, id), { refreshInterval: 4000, shouldRetryOnError: false })
}

/** Revalidates every cached query after a write. Small app, so a broad refresh keeps things simple. */
export function useRefreshAll() {
  const { mutate } = useSWRConfig()
  return useCallback(() => mutate(() => true), [mutate])
}

export function useCrossTabRevalidation(revalidate: () => void) {
  useEffect(() => {
    window.addEventListener('storage', revalidate)
    window.addEventListener('focus', revalidate)
    return () => {
      window.removeEventListener('storage', revalidate)
      window.removeEventListener('focus', revalidate)
    }
  }, [revalidate])
}

const WALLET_PAGE_SIZE = 20

/** Every GigCoin added or deducted, newest first, one page per "Load more". */
export function useWalletHistory() {
  const { isAuthenticated, user } = useAuth()
  const enabled = isAuthenticated && !!user && user.role !== 'ADMIN'
  const swr = useSWRInfinite<Page<WalletTransactionDTO>>(
    (page, prev) => (!enabled || (prev && prev.content.length < WALLET_PAGE_SIZE) ? null : ['/wallet/transactions', user.id, page]),
    ([, , page]) => api.wallet.transactions(page as number, WALLET_PAGE_SIZE),
    { revalidateAll: true, revalidateOnFocus: true },
  )
  return {
    ...swr,
    entries: dedupeById(swr.data?.flatMap((p) => p.content) ?? []),
    hasMore: swr.data?.at(-1)?.content.length === WALLET_PAGE_SIZE,
    loadMore: () => void swr.setSize((n) => n + 1),
  }
}
