import { t } from '@/lib/t'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useSWRConfig } from 'swr'
import {
  BedDouble,
  Bell,
  BellRing,
  Bike,
  Briefcase,
  CheckCheck,
  ClipboardList,
  HandCoins,
  Loader2,
  MapPin,
  ShieldAlert,
  ShoppingBag,
  UserRound,
  Wallet,
  Wrench,
} from 'lucide-react'
import { BrandLoader } from '@/components/brand-loader'
import { PageHeader } from '@/components/layout/app-shell'
import { RequireAuth } from '@/components/require-auth'
import { UserAvatar } from '@/components/user-avatar'
import { Button } from '@/components/ui/button'
import { NOTIFICATIONS_UNREAD_KEY, useNotifications, useUnreadNotificationCount } from '@/hooks/use-api'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { timeAgo } from '@/lib/format'
import { useAuth } from '@/lib/auth'
import { groupNotifications } from '@/lib/notification-groups'
import { hasPushSubscription, isPushSupported, lastPushError, subscribeToPush } from '@/lib/push'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'
import type { NotificationDTO, Page } from '@/types'

const TYPE_ICONS: Record<string, React.ElementType> = {
  APPLICATION: ClipboardList,
  OFFER: HandCoins,
  GIG: Briefcase,
  NEARBY_GIG: MapPin,
  NEARBY_DELIVERY: Bike,
  SERVICE: Wrench,
  STAY: BedDouble,
  ORDER: ShoppingBag,
  WALLET: Wallet,
  REPORT: ShieldAlert,
  ACCOUNT: UserRound,
  RIDER_JOB: Bike,
}

export function NotificationsPage() {
  useDocumentTitle(t('Notifications'))
  const navigate = useNavigate()
  const { mutate: mutateGlobal } = useSWRConfig()
  const list = useNotifications()
  const { data: unread } = useUnreadNotificationCount()
  const hasUnread = (unread?.count ?? 0) > 0 || list.notifications.some((n) => !n.readAt)

  const setRead = (match: (n: NotificationDTO) => boolean) => {
    const now = new Date().toISOString()
    void list.mutate(
      (pages?: Page<NotificationDTO>[]) =>
        pages?.map((p) => ({ ...p, content: p.content.map((n) => (!n.readAt && match(n) ? { ...n, readAt: now } : n)) })),
      { revalidate: false },
    )
  }

  const open = (n: NotificationDTO) => {
    if (!n.readAt) {
      setRead((x) => x.id === n.id)
      void mutateGlobal(NOTIFICATIONS_UNREAD_KEY, (c?: { count: number }) => c && { count: Math.max(0, c.count - 1) }, { revalidate: false })
      api.notifications
        .markRead(n.id)
        .catch(() => void list.mutate())
        .finally(() => void mutateGlobal(NOTIFICATIONS_UNREAD_KEY))
    }
    if (n.link) navigate(n.link)
  }

  const markAllRead = () => {
    setRead(() => true)
    void mutateGlobal(NOTIFICATIONS_UNREAD_KEY, { count: 0 }, { revalidate: false })
    api.notifications
      .markAllRead()
      .catch(() => void list.mutate())
      .finally(() => void mutateGlobal(NOTIFICATIONS_UNREAD_KEY))
  }

  return (
    <>
      <PageHeader
        title={t('Notifications')}
        action={
          hasUnread ? (
            <Button variant="ghost" size="sm" onClick={markAllRead}>
              <CheckCheck className="size-4" aria-hidden="true" />
              {t('Mark all read')}
            </Button>
          ) : null
        }
      />
      <RequireAuth title={t('Log in to see your notifications')}>
        <PushOptIn />
        <NotificationList list={list} onOpen={open} />
      </RequireAuth>
    </>
  )
}

// Per user: a shared device should still offer push to the next person who signs in.
const pushDismissedKey = (userId: number | undefined) => `wegotcha:push-optin-dismissed:${userId ?? 'anon'}`

function PushOptIn() {
  const { user } = useAuth()
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let dismissed = false
    try {
      dismissed = window.localStorage.getItem(pushDismissedKey(user?.id)) === 'true'
    } catch {
      // storage blocked: treat as not dismissed
    }
    if (dismissed || !isPushSupported() || Notification.permission === 'denied') return
    let active = true
    void hasPushSubscription().then(async (subscribed) => {
      if (!active || subscribed) return
      // Already allowed: re-subscribe quietly instead of asking again.
      if (Notification.permission === 'granted' && (await subscribeToPush()) === 'subscribed') return
      if (active) setVisible(true)
    })
    return () => {
      active = false
    }
  }, [user?.id])

  // Permission is requested here only, from the button click, never on mount.
  const turnOn = async () => {
    setBusy(true)
    const result = await subscribeToPush()
    setBusy(false)
    if (result === 'subscribed') setVisible(false)
    else
      setMessage(
        result === 'denied'
          ? t('Notifications are blocked. You can allow them in your browser settings.')
          : t('Phone notifications couldn\'t be turned on. {0}', lastPushError),
      )
  }

  const dismiss = () => {
    try {
      window.localStorage.setItem(pushDismissedKey(user?.id), 'true')
    } catch {
      // storage blocked: hide for this visit only
    }
    setVisible(false)
  }

  if (!visible) return null

  return (
    <section aria-labelledby="push-optin-title" className="mx-4 mt-3 flex items-start gap-3 rounded-2xl border border-border bg-card px-4 py-3.5">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[var(--accent-ink)]">
        <BellRing className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 id="push-optin-title" className="text-sm font-bold">
          {t('Get notified on your phone')}
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{t('Hear about new applications, offers and orders even when the app is closed.')}</p>
        <p role="status" className="mt-1 text-sm font-medium empty:hidden">
          {message}
        </p>
        <div className="mt-2.5 flex gap-2">
          {message ? null : (
            <Button size="sm" onClick={() => void turnOn()} disabled={busy}>
              {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
              {t('Turn on')}
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={dismiss}>
            {message ? t('Dismiss') : t('Not now')}
          </Button>
        </div>
      </div>
    </section>
  )
}

function NotificationList({
  list,
  onOpen,
}: {
  list: ReturnType<typeof useNotifications>
  onOpen: (n: NotificationDTO) => void
}) {
  const { notifications, data, error, isLoading, hasMore, loadMore, isLoadingMore } = list
  const endRef = useRef<HTMLDivElement>(null)
  const loadMoreRef = useRef(loadMore)
  loadMoreRef.current = loadMore

  // The next page loads by itself just before the end of the list comes into view.
  useEffect(() => {
    const end = endRef.current
    if (!end || isLoadingMore) return
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) loadMoreRef.current() }, { root: end.closest('main'), rootMargin: '400px' })
    observer.observe(end)
    return () => observer.disconnect()
  }, [hasMore, isLoadingMore, notifications.length])

  if (isLoading && !data) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-12" role="status">
        <BrandLoader />
        <span className="text-xs font-medium text-muted-foreground">{t('Loading notifications…')}</span>
      </div>
    )
  }

  if (error && !data) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 px-8 py-12 text-center" role="alert">
        <p className="text-lg font-bold">{t('Could not load notifications')}</p>
        <p className="text-sm text-muted-foreground">{error instanceof Error ? error.message : t('Please try again.')}</p>
        <Button onClick={() => void list.mutate()}>{t('Retry')}</Button>
      </div>
    )
  }

  if (!notifications.length) {
    return (
      <div className="mx-4 mt-4 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
          <Bell className="size-6" aria-hidden="true" />
        </span>
        <p className="text-[15px] font-semibold">{t('No notifications yet')}</p>
        <p className="text-sm text-pretty text-muted-foreground">{t('Updates on your gigs, offers and orders show up here.')}</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col pb-6">
      {groupNotifications(notifications).map(({ title, items }) => (
        <section key={title} aria-label={title === 'New' ? t('New') : t('Earlier')}>
          <h2 className="px-4 pt-3.5 pb-1.5 text-[17px] font-extrabold">{title === 'New' ? t('New') : t('Earlier')}</h2>
          <ul className="flex flex-col">
            {items.map((n) => (
              <li key={n.id}>
                <NotificationRow notification={n} onOpen={onOpen} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      {hasMore ? (
        <div ref={endRef} className="flex h-16 items-center justify-center" role="status">
          <Loader2 className="size-5 animate-spin text-muted-foreground" aria-label={t('Loading')} />
        </div>
      ) : null}
    </div>
  )
}

/** The person's photo with a small icon of what it is about. Messages from wegotcha itself show the icon alone. */
function NotificationRow({ notification: n, onOpen }: { notification: NotificationDTO; onOpen: (n: NotificationDTO) => void }) {
  const unread = !n.readAt
  const Icon = TYPE_ICONS[n.type] ?? Bell

  return (
    <button
      type="button"
      onClick={() => onOpen(n)}
      className={cn('flex w-full items-center gap-3 px-4 py-2.5 text-left outline-none transition-colors hover:bg-secondary/60 focus-visible:bg-secondary', unread && 'bg-primary-soft')}
    >
      {n.actorName ? (
        <span className="relative shrink-0">
          <UserAvatar user={{ id: n.actorId ?? 0, fullName: n.actorName, avatarUrl: n.actorAvatarUrl ?? null }} className="size-14 text-lg" />
          <span className="absolute -right-1 -bottom-0.5 flex size-6 items-center justify-center rounded-full bg-[var(--accent-primary)] text-primary-foreground ring-2 ring-background">
            <Icon className="size-3.5" aria-hidden="true" />
          </span>
        </span>
      ) : (
        <span className={cn('flex size-14 shrink-0 items-center justify-center rounded-full border border-border bg-card', unread ? 'text-[var(--accent-ink)]' : 'text-muted-foreground')}>
          <Icon className="size-6" aria-hidden="true" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className={cn('block truncate text-[15px]', unread ? 'font-extrabold' : 'font-semibold')}>
          {unread ? <span className="sr-only">{t('Unread:')}{' '}</span> : null}
          {n.title}
        </span>
        <span className={cn('mt-px line-clamp-2 text-sm', unread ? 'text-foreground' : 'text-muted-foreground')}>{n.body}</span>
        <span className={cn('mt-0.5 block text-xs', unread ? 'font-bold text-[var(--accent-ink)]' : 'text-muted-foreground')}>{timeAgo(n.createdAt)}</span>
      </span>
      {unread ? <span className="size-2.5 shrink-0 rounded-full bg-primary" aria-hidden="true" /> : null}
    </button>
  )
}
