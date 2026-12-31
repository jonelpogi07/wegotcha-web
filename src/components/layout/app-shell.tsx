import { t } from '@/lib/t'
import { NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router'
import { countOffersAwaitingMe } from '@/lib/explore-pills'
import { lazy, Suspense, useEffect, useRef } from 'react'
import { ArrowLeft, Bell, House, MessageCircle, Plus, Shield, UserRound } from 'lucide-react'
import { BrandLoader } from '@/components/brand-loader'
import { InstallPwaPrompt } from '@/components/InstallPwaPrompt'
import { useActiveRiderJobs, useChatThreads, useMyApplications, useMyPartnerRider, usePushRefresh, useRefreshFeeds, useUnreadNotificationCount } from '@/hooks/use-api'
import { useRiderLocation } from '@/hooks/use-rider-location'
import { useGoBack } from '@/hooks/use-go-back'
import { canChat, isStayThread } from '@/lib/application-access'
import { useAuth } from '@/lib/auth'
import { UserAvatar } from '@/components/user-avatar'
import { canDeliver } from '@/lib/rider-order'
import { cn } from '@/lib/utils'
import { loginHref } from '@/components/require-auth'
import { PostJobModalProvider, usePostJobModal } from '@/context/PostJobModalContext'
import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal'
import { VoiceToGigSheet, isSpeechRecognitionSupported } from '@/components/explore/voice-to-gig-sheet'
import { HomeLocationSheet } from '@/components/home-location-sheet'
import { TermsGate } from '@/components/terms-gate'

const PostJobModalContent = lazy(() => import('@/pages/post-job-page').then((m) => ({ default: m.PostJobModalContent })))

interface NavItem {
  to: string
  label: string
  icon: React.ElementType
  isCenter?: boolean
  onClick?: () => void
}

const NAV_ITEMS: NavItem[] = [
  // Stays English in Tagalog, like in other apps; t('Home') is the word for a house.
  { to: '/explore', label: 'Home', icon: House },
  { to: '/notifications', label: t('Notifications'), icon: Bell },
  { to: '/post-job', label: t('Post Gig'), icon: Plus, isCenter: true },
  { to: '/messages', label: t('Chats'), icon: MessageCircle },
  { to: '/profile', label: t('Profile'), icon: UserRound },
]

const ADMIN_ITEM = { to: '/admin', label: t('Admin'), icon: Shield }
const ADMIN_NAV_ITEMS: NavItem[] = [
  { to: '/profile', label: t('Profile'), icon: UserRound },
  ADMIN_ITEM,
]

/** Shown while the files of a page load. */
export function PageLoading() {
  return (
    <div className="flex flex-1 items-center justify-center py-16">
      <BrandLoader label={t('Loading')} />
    </div>
  )
}

export function AppShell() {
  return (
    <PostJobModalProvider>
      <AppShellInner />
    </PostJobModalProvider>
  )
}

function AppShellInner() {
  const { pathname } = useLocation()
  const isAdminRoute = pathname.startsWith('/admin')
  // Edit gig has its own row of buttons at the bottom, like the phone app.
  const isEditGig = /^\/jobs\/[^/]+\/edit$/.test(pathname)
  const isSubPage = pathname === '/top-up' || isEditGig

  return (
    <div className="min-h-dvh overflow-x-hidden bg-background sm:py-6">
      <div
        className={cn(
          'relative mx-auto flex h-dvh w-full max-w-md flex-col overflow-hidden bg-background sm:h-[calc(100dvh-3rem)] sm:rounded-[2rem] sm:border sm:border-border sm:shadow-float',
          isAdminRoute && 'md:max-w-7xl',
        )}
      >
        <main className={cn('no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto', !isEditGig && 'pb-[calc(5rem+env(safe-area-inset-bottom))]', isAdminRoute && 'md:pb-0')}>
          <Suspense fallback={<PageLoading />}>
            <Outlet />
          </Suspense>
        </main>
        <InstallPwaPrompt />
        <TermsGate />
        {!isSubPage && !isAdminRoute && <BottomNav />}
        <PostJobModal />
        <VoiceToGigModal />
        <HomeLocationSheet />
        <RiderLocationReporter />
      </div>
    </div>
  )
}

/** Keeps an approved rider's location live on every page while available or holding an order. */
function RiderLocationReporter() {
  const { pathname } = useLocation()
  const [searchParams] = useSearchParams()
  const { data: rider } = useMyPartnerRider()
  const approved = canDeliver(rider)
  const { data: active } = useActiveRiderJobs(approved)
  // The Orders tab runs its own tracker for the feed; skip here to avoid double posts.
  useRiderLocation(approved && !(pathname === '/explore' && searchParams.get('tab') === 'orders') && (Boolean(rider?.isAvailable) || (active?.length ?? 0) > 0))
  return null
}

function VoiceToGigModal() {
  const { voiceSheetOpen, voiceAutoStart, closeVoiceToGig, open } = usePostJobModal()

  return (
    <VoiceToGigSheet
      open={voiceSheetOpen}
      autoStart={voiceAutoStart}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) closeVoiceToGig()
      }}
      onContinue={open}
    />
  )
}

function PostJobModal() {
  const { isOpen, close } = usePostJobModal()

  if (!isOpen) return null
  return (
    <Suspense fallback={<BottomSheetModal isOpen onClose={close} title={t('Post a gig')} className="h-[86dvh] max-h-[86dvh]"><PageLoading /></BottomSheetModal>}>
      <PostJobModalContent />
    </Suspense>
  )
}

function BottomNav() {
  const { user, isAuthenticated } = useAuth()
  usePushRefresh()
  const refreshFeeds = useRefreshFeeds()
  const { data: threads } = useChatThreads({ refreshInterval: 30_000 })
  const { data: myApplications } = useMyApplications()
  const { data: unreadNotifications } = useUnreadNotificationCount({ refreshInterval: 30_000 })
  const { open: openPostJobModal, openVoiceToGig } = usePostJobModal()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const isAdmin = user?.role === 'ADMIN'
  const holdTimerRef = useRef<number | null>(null)
  const pointerIsDownRef = useRef(false)
  const longPressTriggeredRef = useRef(false)
  const speechRecognitionSupported = isSpeechRecognitionSupported()

  const handleOpenPostJob = () => {
    if (!isAuthenticated) {
      navigate(loginHref(pathname))
      return
    }
    openPostJobModal()
  }

  function clearHoldTimer() {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current)
      holdTimerRef.current = null
    }
  }

  function handlePostPointerDown(event: React.PointerEvent<HTMLButtonElement>) {
    if (!speechRecognitionSupported || !event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return
    clearHoldTimer()
    pointerIsDownRef.current = true
    longPressTriggeredRef.current = false
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null
      if (!pointerIsDownRef.current) return
      pointerIsDownRef.current = false
      longPressTriggeredRef.current = true
      openVoiceToGig(true)
    }, 450)
  }

  function handlePostPointerUp() {
    pointerIsDownRef.current = false
    clearHoldTimer()
  }

  function handlePostPointerCancel() {
    pointerIsDownRef.current = false
    clearHoldTimer()
    longPressTriggeredRef.current = false
  }

  function handlePostPointerLeave() {
    pointerIsDownRef.current = false
    clearHoldTimer()
  }

  function handlePostClick(event: React.MouseEvent<HTMLButtonElement>) {
    if (longPressTriggeredRef.current && event.detail !== 0) {
      event.preventDefault()
      event.stopPropagation()
      longPressTriggeredRef.current = false
      return
    }
    longPressTriggeredRef.current = false
    handleOpenPostJob()
  }

  useEffect(() => () => clearHoldTimer(), [])
  const items = isAdmin ? ADMIN_NAV_ITEMS : NAV_ITEMS
  const unread = (threads ?? [])
    .filter(
      (t) =>
        isStayThread(t.id) ||
        canChat(t.applicationStatus) ||
        (t.jobStatus === 'CANCELLED' && t.hasReportNotice),
    )
    .reduce((total, thread) => total + thread.unreadCount, 0)
  // Counteroffers waiting on me as an applicant; the list is already polled live.
  const offersAwaitingMe = countOffersAwaitingMe(myApplications?.content ?? [])
  const badges: Record<string, number> = {
    '/messages': unread,
    '/explore': offersAwaitingMe,
    '/notifications': unreadNotifications?.count ?? 0,
  }

  if (isAdmin) {
    return (
      <nav
        aria-label={t('Primary')}
        className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md border-t border-border/80 bg-card/90 backdrop-blur-xl pb-[env(safe-area-inset-bottom)] overflow-visible sm:absolute"
      >
        <ul className="grid grid-cols-2 items-end">
          {ADMIN_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) =>
                  cn(
                    'flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold text-muted-foreground transition-colors outline-none focus-visible:bg-secondary',
                    isActive && 'text-[var(--accent-ink)]',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'relative flex h-8 w-12 items-center justify-center rounded-full transition-all',
                        isActive && 'bg-primary-soft ring-1 ring-inset ring-[var(--accent-border)]',
                      )}
                    >
                      <Icon className="size-5" aria-hidden="true" strokeWidth={isActive ? 2.4 : 2} />
                    </span>
                    <span className={isActive ? 'text-[var(--accent-ink)]' : ''}>{label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    )
  }

  const centerItem = items.find((item) => item.isCenter)!
  const regularItems = items.filter((item) => !item.isCenter)
  const orderedItems: NavItem[] = [regularItems[0], regularItems[1], centerItem, regularItems[2], regularItems[3]]
  const NAV_COLUMNS = ['col-start-1', 'col-start-2', 'col-start-3', 'col-start-4', 'col-start-5']

  return (
    <nav
      aria-label={t('Primary')}
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md border-t border-border/80 bg-card/90 backdrop-blur-xl pb-[env(safe-area-inset-bottom)] overflow-visible sm:absolute"
    >
      <ul className="grid grid-cols-5 items-end">
        {orderedItems.map(({ to, label, icon: Icon, isCenter }, index) => (
          <li key={to} className={cn(NAV_COLUMNS[index], isCenter && 'flex flex-col items-center')}>
            {isCenter ? (
              <button
                type="button"
                onPointerDown={handlePostPointerDown}
                onPointerUp={handlePostPointerUp}
                onPointerCancel={handlePostPointerCancel}
                onPointerLeave={handlePostPointerLeave}
                onContextMenu={(event) => event.preventDefault()}
                onClick={handlePostClick}
                className="select-none touch-none -mt-6 flex flex-col items-center justify-end gap-1.5 text-[11px] font-semibold text-[var(--accent-ink)] transition-colors outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
              >
                <span
                  className={cn(
                    'relative z-10 flex shrink-0 h-13 w-13 items-center justify-center rounded-full bg-[var(--accent-primary)] text-primary-foreground shadow-raised ring-4 ring-background transition-all duration-200',
                  )}
                >
                  <Icon className="size-7 stroke-2" aria-hidden="true" />
                </span>
                <span className="text-[var(--accent-ink)]">{label}</span>
              </button>
            ) : (
              <NavLink
                to={to}
                onClick={(event) => {
                  // Tapping Home while it is open goes back to the top and loads what is new.
                  if (to !== '/explore' || pathname !== '/explore' || event.metaKey || event.ctrlKey || event.shiftKey) return
                  event.preventDefault()
                  document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' })
                  void refreshFeeds()
                }}
                className={({ isActive }) =>
                  cn(
                    'flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold text-muted-foreground transition-colors outline-none focus-visible:bg-secondary',
                    isActive && 'text-[var(--accent-ink)]',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'relative flex h-8 w-12 items-center justify-center rounded-full transition-all',
                        isActive && 'bg-primary-soft ring-1 ring-inset ring-[var(--accent-border)]',
                      )}
                    >
                      {to === '/profile' && user?.avatarUrl ? <UserAvatar user={user} className="size-6.5" /> : <Icon className="size-5" aria-hidden="true" strokeWidth={isActive ? 2.4 : 2} />}
                      {badges[to] > 0 ? (
                        <span className="absolute -top-1.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground ring-2 ring-card">
                          {badges[to] > 9 ? '9+' : badges[to]}
                        </span>
                      ) : null}
                    </span>
                    <span className={isActive ? 'text-[var(--accent-ink)]' : ''}>{label}</span>
                  </>
                )}
              </NavLink>
            )}
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** Back to the previous in-app page; `fallback` only when the page was opened directly. */
function BackButton({ fallback }: { fallback: string }) {
  const goBack = useGoBack(fallback)
  return (
    <button type="button" onClick={goBack} aria-label={t('Back')} className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-full text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
      <ArrowLeft className="size-5" aria-hidden="true" />
    </button>
  )
}

export function PageHeader({ title, action, className, backTo }: { title: string; action?: React.ReactNode; className?: string; backTo?: string }) {
  return (
    <header
      className={cn(
        'sticky top-0 z-30 flex h-[calc(4rem+env(safe-area-inset-top))] shrink-0 items-center justify-between gap-3 pt-[env(safe-area-inset-top)] border-b border-border/80 bg-background px-4',
        className,
      )}
    >
      {backTo ? <BackButton fallback={backTo} /> : null}
      <h1 className="min-w-0 flex-1 truncate text-[17px] leading-tight font-bold text-foreground sm:text-lg">{title}</h1>
      {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
    </header>
  )
}