import { t } from '@/lib/t'
import { startTransition, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type TouchEvent as ReactTouchEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { ArrowUpDown, Search, SearchX, X, Briefcase, Users, Store, Wrench, Mic, HelpCircle, Package, BedDouble, Home, Zap, Bookmark } from 'lucide-react'
import { OrdersPaymentChips, OrdersTab } from '@/components/rider/orders-tab'
import { CategoryPills, FilterButton, type FeedFilters } from '@/components/explore/explore-controls'
import { BrandLogo } from '@/components/brand-logo'
import { JobCard, JobCardSkeleton } from '@/components/job-card'
import { PitchSheet } from '@/components/pitch-sheet'
import { loginHref } from '@/components/require-auth'
import { cardApply } from '@/lib/card-apply'
import { UserAvatar } from '@/components/user-avatar'
import { Button } from '@/components/ui/button'
import { GigCoinBadge } from '@/components/GigCoinBadge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useJobSearch, useNearbyGigsters, useRefreshFeeds, useBrowseRevalidate, useMerchants, useServiceProviders, useProperties } from '@/hooks/use-api'
import { CATEGORY_LABELS, MERCHANT_CATEGORIES, MERCHANT_CATEGORY_LABELS, SERVICE_CATEGORIES, SERVICE_CATEGORY_LABELS, PROPERTY_TYPES, PROPERTY_TYPE_LABELS } from '@/lib/format'
import { canDeliver } from '@/lib/rider-order'
import { cn } from '@/lib/utils'
import { NearestChip, SavedChip, ToggleChip } from '@/components/location/nearest-chip'
import { toggleUrgent, urgentOnly } from '@/lib/urgent'
import { AreaCard } from '@/components/explore/area-card'
import { areaCard, countLabel, isNear, nothingChosen } from '@/lib/area'
import { homeOf, nearestFirst, pinKm, withinKm } from '@/lib/geo'
import { useAuth } from '@/lib/auth'
import { api } from '@/services/api'
import type { JobCategory, JobPostDTO, NearbyGigsterDTO, MerchantCategory, RiderPaymentMethod, ServiceCategory } from '@/types'
import { GigsterSetupCard } from '@/components/gigster/gigster-setup'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { MerchantCard } from '@/components/merchant/merchant-card'
import { MerchantCardSkeleton } from '@/components/merchant/merchant-card-skeleton'
import { ServiceCard } from '@/components/service/service-card'
import { GigsterCard } from '@/components/gigster/gigster-card'
import { GigsterDetailSheet } from '@/components/gigster/gigster-detail-sheet'
import { InviteGigsterModal } from '@/components/gigster/invite-gigster-modal'
import { ServiceCardSkeleton } from '@/components/service/service-card-skeleton'
import { PropertyCard } from '@/components/property/property-card'
import { PropertyCardSkeleton } from '@/components/property/property-card-skeleton'
import { useSystemSettings } from '@/hooks/use-system-settings'
import { FeatureTutorialModal, VOICE_SEARCH_TUTORIAL_STEPS } from '@/components/feature-tutorial-modal'
import { MicPermissionDialog } from '@/components/mic-permission-dialog'
import { filterAndRankSearchResults, getSearchMatchScore, getSearchNotice, mergeSearchResults } from '@/lib/catalog-search'
import {
  findExploreTabIntent,
  hasIncompleteTabKeywordPhrase,
  queryForTab,
  resolveSearchTab,
  searchTermForTab,
  type ExploreTab,
  type ExploreTabIntent,
} from '@/lib/explore-search'
import { matchesGigsterFilters } from '@/lib/gigster-filters'
import { getManilaDateTimeParts } from '@/lib/date-time'
import { PullToRefresh } from '@/components/ui/pull-to-refresh'
import { ExplorePillToggle } from '@/components/explore/explore-pill-toggle'
import { ExploreMineView } from '@/components/explore/mine/explore-mine-view'
import { canCollapseHeader, dragTranslation, NEAR_TOP, nextCollapse, pageOffset, swipeTarget, type CollapseState } from '@/lib/header-collapse'
import { countOffersAwaitingMe, hasPills, parsePill, PILL_ORDER, type ExplorePill } from '@/lib/explore-pills'
import { useFavorites, useMyApplications, useMyIdCheck, useMyMerchant, useMyPartnerRider, useMyProperties, useMyServiceProvider, useMyStays } from '@/hooks/use-api'
import { onlySaved } from '@/lib/saved'
import { stayAwaitingMe } from '@/lib/stay-negotiation'
import {
  DEFAULT_PROPERTY_FILTERS,
  PropertyActiveFilters,
  PropertyFilterButton,
  countActivePropertyFilters,
  applyPropertyFilters,
  type PropertyFilters,
} from '@/components/property/property-filters'

interface VoiceSearchResultLike {
  readonly 0: { transcript: string; isFinal: boolean }
}

interface VoiceSearchResultsLike {
  readonly length: number
  readonly [index: number]: VoiceSearchResultLike
}

interface VoiceSearchResultEvent extends Event {
  readonly results: VoiceSearchResultsLike
}

interface VoiceSearchErrorEvent extends Event {
  readonly error: string
}

interface VoiceSearchRecognition {
  continuous: boolean
  interimResults: boolean
  lang: string
  onstart: (() => void) | null
  onresult: ((event: VoiceSearchResultEvent) => void) | null
  onerror: ((event: VoiceSearchErrorEvent) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type VoiceSearchRecognitionConstructor = new () => VoiceSearchRecognition
type VoiceSearchWindow = Window & {
  SpeechRecognition?: VoiceSearchRecognitionConstructor
  webkitSpeechRecognition?: VoiceSearchRecognitionConstructor
}

function getVoiceSearchRecognitionConstructor() {
  if (typeof window === 'undefined') return null
  const speechWindow = window as VoiceSearchWindow
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition ?? null
}

function getVoiceSearchErrorMessage(error: string) {
  if (error === 'not-allowed' || error === 'service-not-allowed') {
    return t('Microphone access was blocked. Allow microphone access in your browser settings, then try voice search again.')
  }
  if (error === 'audio-capture') {
    return t('We could not access a microphone. Check your device and permissions, then try again.')
  }
  if (error === 'no-speech') return t('We did not catch any speech. Try again when you are ready.')
  if (error === 'network') return t('Voice search needs an internet connection. Check your connection and try again.')
  return t('Voice search could not start. Please try typing your search instead.')
}

function normalizeVoiceSearchQuery(results: VoiceSearchResultsLike) {
  return Array.from({ length: results.length }, (_result, index) => results[index][0].transcript)
    .join(' ')
    .replace(/\s+/g, ' ')
    .replace(/[.!?,;:…]+$/u, '')
    .trim()
    .slice(0, 500)
}

/** One shared empty list, so nothing is worked out again while gigsters are not loaded. */
const NO_GIGSTERS: NearbyGigsterDTO[] = []
const EXPLORE_TAB_ORDER: readonly ExploreTab[] = ['gigs', 'gigsters', 'orders', 'merchant', 'services', 'properties']
// Survive Explore unmounting (opening a detail page), so coming back restores the tab and its scroll.
let lastExploreTab: ExploreTab = 'gigs'
const savedTabScrollTops: Partial<Record<ExploreTab, number>> = {}
/** Scroll movement (px) ignored before the header reacts, so it never jitters. */
const HEADER_SCROLL_THRESHOLD = 10
/** Downward finger drag (px) at the top of the feed that pulls the header back. */
const HEADER_PULL_THRESHOLD = 40
/** Breathing room kept above the pinned mode switcher when the header collapses. */
const PINNED_SWITCHER_GAP = 8
/** How long (ms) the page slides after the finger lets go. */
const SWIPE_SETTLE_MS = 200
/** Wait (ms) before the tabs next to the current one are prepared, so they never slow the current one down. */
const NEIGHBOUR_DELAY_MS = 200

/** True when the touch started inside something that already scrolls sideways (pills, carousels). */
function startsInHorizontalScroller(target: Element | null, boundary: Element) {
  for (let node = target; node && node !== boundary; node = node.parentElement) {
    const { overflowX } = getComputedStyle(node)
    if ((overflowX === 'auto' || overflowX === 'scroll') && node.scrollWidth > node.clientWidth) return true
  }
  return false
}

type GigsterSort = 'recommended' | 'nearest' | 'rating' | 'completed'
const GIGSTER_SORT_OPTIONS: { value: GigsterSort; label: string }[] = [
  { value: 'recommended', label: t('Recommended') },
  { value: 'nearest', label: t('Nearest first') },
  { value: 'rating', label: t('Highest Rating') },
  { value: 'completed', label: t('Most Gigs Completed') },
]

function getTodayDateKey() {
  const { year, month, day } = getManilaDateTimeParts(new Date())
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function CatalogCategoryPills<Category extends string>({
  value,
  categories,
  labels,
  onChange,
  multi = false,
}: {
  value: Category | Category[] | undefined
  categories: readonly Category[]
  labels: Record<Category, string>
  onChange: (value: Category | Category[] | undefined) => void
  multi?: boolean
}) {
  const selectedValues = Array.isArray(value) ? value : (value ? [value] : [])
  const isSelected = (cat: Category) => selectedValues.includes(cat)
  
  return (
    <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 py-1" role="group" aria-label={t('Categories')}>
      <button
        type="button"
        aria-pressed={selectedValues.length === 0}
        onClick={() => onChange(multi ? [] : undefined)}
        className={cn(
          'h-9 shrink-0 rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          selectedValues.length === 0
            ? 'border-foreground bg-foreground text-background shadow-card'
            : 'border-border bg-card text-muted-foreground hover:border-border-strong hover:text-foreground',
        )}
      >
        {t('All')}
      </button>
      {categories.map((category) => (
        <button
          key={category}
          type="button"
          aria-pressed={isSelected(category)}
          onClick={() => {
            if (multi) {
              const next = isSelected(category)
                ? selectedValues.filter(c => c !== category)
                : [...selectedValues, category]
              onChange(next.length > 0 ? next : undefined)
            } else {
              onChange(isSelected(category) ? undefined : category)
            }
          }}
          className={cn(
            'h-9 shrink-0 rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
            isSelected(category)
              ? 'border-foreground bg-foreground text-background shadow-card'
              : 'border-border bg-card text-muted-foreground hover:border-border-strong hover:text-foreground',
          )}
        >
          {labels[category]}
        </button>
      ))}
    </div>
  )
}

/** The empty list under the Saved filter, whatever else is chosen. */
function NothingSaved() {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
      <Bookmark className="size-8 text-muted-foreground" aria-hidden="true" />
      <p className="font-semibold">{t('Nothing saved here')}</p>
      <p className="text-sm text-muted-foreground">{t('Tap the bookmark on a card to save it. Tap Saved again to see everything.')}</p>
    </div>
  )
}

export function ExplorePage() {
  const { user, isAuthenticated } = useAuth()
  const { data: systemSettings } = useSystemSettings()
  const [searchParams, setSearchParams] = useSearchParams()
  const [tab, setTab] = useState<ExploreTab>(() => {
    const raw = searchParams.get('tab')
    const requested = (raw === 'tricycle' ? 'orders' : raw) as ExploreTab | null
    return requested && EXPLORE_TAB_ORDER.includes(requested) ? requested : lastExploreTab
  })
  // The pill lives only in the URL, so same-route links (job card → ?pill=mine&gig=…) and back/forward switch it.
  // Right after a tab switch the URL still names the old tab; its pill is not the new tab's.
  const urlTab = searchParams.get('tab')
  const pill = EXPLORE_TAB_ORDER.some((id) => id === urlTab) && urlTab !== tab ? 'all' : parsePill(searchParams.get('pill'))
  const setPill = useCallback((next: ExplorePill) => {
    // A list scrolled down would slide in out of view; start the new pill at the top.
    headerRef.current?.closest('main')?.scrollTo({ top: 0 })
    setSearchParams((params) => {
      if (next === 'all') params.delete('pill')
      else params.set('pill', next)
      return params
    }, { replace: true })
  }, [setSearchParams])
  // Which side the new pill's content slides in from; derived from the URL so back/forward and deep links animate too.
  const lastPillRef = useRef({ tab, pill })
  const pillEnterFromRef = useRef<'left' | 'right' | null>(null)
  if (lastPillRef.current.tab !== tab) {
    pillEnterFromRef.current = null
    lastPillRef.current = { tab, pill }
  } else if (lastPillRef.current.pill !== pill) {
    pillEnterFromRef.current = PILL_ORDER.indexOf(pill) > PILL_ORDER.indexOf(lastPillRef.current.pill) ? 'right' : 'left'
    lastPillRef.current = { tab, pill }
  }
  const pillEnterFrom = pillEnterFromRef.current
  const pillTabOf = (id: ExploreTab) => hasPills(id) && user?.role !== 'ADMIN' ? id : null
  const pillTab = pillTabOf(tab)
  // Store orders / Requests / Guests are for partners only, like the Profile dashboards.
  const { data: myMerchant, isLoading: myMerchantLoading } = useMyMerchant()
  const { data: myProvider, isLoading: myProviderLoading } = useMyServiceProvider()
  const { data: myProperties, isLoading: myPropertiesLoading } = useMyProperties()
  const hidesIncoming = (id: ExploreTab) => id === 'merchant' ? !myMerchant
    : id === 'services' ? !myProvider
    : id === 'properties' ? !myProperties?.length
    : false
  const hideIncoming = pillTab !== null && hidesIncoming(pillTab)
  const partnerLoading = myMerchantLoading || myProviderLoading || myPropertiesLoading
  useEffect(() => {
    if (pill === 'incoming' && hideIncoming && !partnerLoading) setPill('all')
  }, [pill, hideIncoming, partnerLoading, setPill])
  const { data: myApplications } = useMyApplications()
  const navigate = useNavigate()
  const { data: myIdCheck } = useMyIdCheck()
  // One form for the whole list; the gig stays set while the form slides away.
  const [pitchJob, setPitchJob] = useState<JobPostDTO | null>(null)
  const [pitchOpen, setPitchOpen] = useState(false)
  const applyState = (job: JobPostDTO) => isAuthenticated && !user ? null : cardApply(job, user, myApplications?.content, myIdCheck?.status)
  const startApply = (job: JobPostDTO) => {
    const state = applyState(job)
    if (state === 'login') return void navigate(loginHref(`/jobs/${job.id}`))
    if (state === 'verify') return void navigate('/verify-id')
    setPitchJob(job)
    setPitchOpen(true)
  }
  const offersAwaitingMe = countOffersAwaitingMe(myApplications?.content ?? [])
  const { data: ownerStays } = useMyStays({ role: 'owner' })
  const { data: guestStays } = useMyStays({ role: 'guest' })
  const staysAwaitingOwner = (ownerStays ?? []).filter((s) => stayAwaitingMe(s, 'owner')).length
  const staysAwaitingGuest = (guestStays ?? []).filter((s) => stayAwaitingMe(s, 'guest')).length
  // The tab lives in the URL so history back (and links like /explore?tab=merchant) land on it; switching tab drops the pill.
  useEffect(() => {
    lastExploreTab = tab
    if (searchParams.get('tab') !== tab) {
      setSearchParams((params) => {
        params.set('tab', tab)
        params.delete('pill')
        return params
      }, { replace: true })
    }
  }, [tab, searchParams, setSearchParams])
  const activeTabRef = useRef(tab)
  const voiceSearchSourceTabRef = useRef<ExploreTab>(tab)
  const [isVoiceSearching, setIsVoiceSearching] = useState(false)
  const [voiceSearchError, setVoiceSearchError] = useState<string | null>(null)
  const [micBlocked, setMicBlocked] = useState(false)
  const voiceSearchRecognitionRef = useRef<VoiceSearchRecognition | null>(null)
  const voiceSearchSilenceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const voiceSearchStopRequestedRef = useRef(false)
  const voiceSearchSilenceNoticeShownRef = useRef(false)
  const [tabEnterFrom, setTabEnterFrom] = useState<'left' | 'right' | null>(null)
  const selectExploreTab = useCallback((nextTab: ExploreTab, swiped = false) => {
    if (nextTab !== activeTabRef.current) {
      // A swiped page is already in place, so it must not slide in again.
      setTabEnterFrom(swiped ? null : EXPLORE_TAB_ORDER.indexOf(nextTab) > EXPLORE_TAB_ORDER.indexOf(activeTabRef.current) ? 'right' : 'left')
    }
    activeTabRef.current = nextTab
    if (voiceSearchRecognitionRef.current) voiceSearchSourceTabRef.current = nextTab
    setTab(nextTab)
  }, [])

  useEffect(() => {
    if (tab === 'merchant' && systemSettings?.merchantsEnabled === false) selectExploreTab('gigs')
    if (tab === 'services' && systemSettings?.servicesEnabled === false) selectExploreTab('gigs')
    if (tab === 'orders' && systemSettings?.ridersEnabled === false) selectExploreTab('gigs')
    if (tab === 'properties' && systemSettings?.propertiesEnabled === false) selectExploreTab('gigs')
  }, [selectExploreTab, tab, systemSettings?.merchantsEnabled, systemSettings?.servicesEnabled, systemSettings?.ridersEnabled, systemSettings?.propertiesEnabled])
  const [queries, setQueries] = useState<Record<ExploreTab, string>>({
    gigs: '',
    orders: '',
    gigsters: '',
    merchant: '',
    services: '',
    properties: '',
  })
  const [searchInputs, setSearchInputs] = useState<Record<ExploreTab, string>>({
    gigs: '',
    orders: '',
    gigsters: '',
    merchant: '',
    services: '',
    properties: '',
  })
  const query = searchInputs[tab]
  const deferredQueries = useDeferredValue(queries)
  const deferredQuery = deferredQueries[tab]
  // Each tab keeps its own search, also while it waits next to the current one.
  const gigsQuery = deferredQueries.gigs.trim()
  const gigstersQuery = deferredQueries.gigsters.trim()
  const storesQuery = deferredQueries.merchant.trim()
  const servicesQuery = deferredQueries.services.trim()
  const staysQuery = deferredQueries.properties.trim()
  // The tabs next to this one are loaded and drawn ahead (touch screens only), so a swipe has something to show.
  const [readyTabs, setReadyTabs] = useState<readonly ExploreTab[]>([])
  const isLive = (id: ExploreTab) => id === tab || readyTabs.includes(id)

  // A submitted search that names another tab; resolved once the current tab's results are in.
  const [pendingTabIntent, setPendingTabIntent] = useState<{ sourceTab: ExploreTab; query: string; intent: ExploreTabIntent } | null>(null)

  function applySearchQuery(nextQuery: string, sourceTab: ExploreTab, isFinal = false) {
    const intent = findExploreTabIntent(nextQuery)
    if (intent && !isFinal && hasIncompleteTabKeywordPhrase(nextQuery, intent)) {
      setQueries((current) => ({ ...current, [sourceTab]: nextQuery }))
      setSearchInputs((current) => ({ ...current, [sourceTab]: nextQuery }))
      return
    }
    // Search the current tab first; only a submitted search may move to another tab.
    const cleanedQuery = queryForTab(nextQuery, sourceTab)
    setQueries((current) => ({ ...current, [sourceTab]: cleanedQuery }))
    setSearchInputs((current) => ({
      ...current,
      [sourceTab]: isFinal ? cleanedQuery : nextQuery, // never rewrite the box while someone is typing
    }))
    setPendingTabIntent(isFinal && intent && intent.tab !== sourceTab ? { sourceTab, query: nextQuery, intent } : null)
  }

  const [category, setCategory] = useState<JobCategory | undefined>()

  const [merchantCategory, setMerchantCategory] = useState<MerchantCategory[] | undefined>()
  const [serviceCategory, setServiceCategory] = useState<ServiceCategory | undefined>()
  const [propertyFilters, setPropertyFilters] = useState<PropertyFilters>(DEFAULT_PROPERTY_FILTERS)
  const todayKey = getTodayDateKey()
  const [filters, setFilters] = useState<FeedFilters>({ minPay: undefined, availableDays: [], rateType: [], compensationTypes: [] })
  // Distance filters, one per tab. They need a home pin, so without one they are ignored.
  const home = homeOf(user)
  // Shared by the lists that have no sort of their own (Gigs, Stores, Services).
  const [nearestOn, setNearestOn] = useState(false)
  const nearest = nearestOn && home != null
  // One switch per tab: Saved left on in one tab must not empty the next.
  const [savedTabs, setSavedTabs] = useState<Partial<Record<ExploreTab, boolean>>>({})
  const savedOn = (id: ExploreTab) => Boolean(user && savedTabs[id])
  const { data: favorites } = useFavorites()
  const gigsterSorts = GIGSTER_SORT_OPTIONS.filter((o) => o.value !== 'nearest' || home)
  const [gigMaxKm, setGigKm] = useState<number | null>(null)
  const [gigsterMaxKm, setGigsterKm] = useState<number | null>(null)
  const [merchantMaxKm, setMerchantKm] = useState<number | null>(null)
  const [serviceMaxKm, setServiceKm] = useState<number | null>(null)
  const gigKm = home ? gigMaxKm : null
  const gigsterKm = home ? gigsterMaxKm : null
  const merchantKm = home ? merchantMaxKm : null
  const serviceKm = home ? serviceMaxKm : null
  const nothingNear = (km: number) => t('Nothing within {0} km. Try a longer distance.', km)
  const [gigsterSort, setGigsterSort] = useState<GigsterSort>('recommended')
  // Orders keeps its payment filter in the header row, like every other tab's chips.
  const [orderPayment, setOrderPayment] = useState<RiderPaymentMethod | null>(null)
  const [inviteTargetGigster, setInviteTargetGigster] = useState<NearbyGigsterDTO | null>(null)
  const [detailGigster, setDetailGigster] = useState<NearbyGigsterDTO | null>(null)
  const [detailServiceId, setDetailServiceId] = useState<number | undefined>()

  const refreshFeeds = useRefreshFeeds()
  useBrowseRevalidate()

  useDocumentTitle('Home')

  function clearVoiceSearchSilenceTimeout() {
    if (voiceSearchSilenceTimeoutRef.current !== null) {
      clearTimeout(voiceSearchSilenceTimeoutRef.current)
      voiceSearchSilenceTimeoutRef.current = null
    }
  }

  function stopVoiceSearch(dueToSilence = false) {
    clearVoiceSearchSilenceTimeout()
    const recognition = voiceSearchRecognitionRef.current
    if (!recognition || voiceSearchStopRequestedRef.current) return
    voiceSearchStopRequestedRef.current = true
    if (dueToSilence && !voiceSearchSilenceNoticeShownRef.current) {
      voiceSearchSilenceNoticeShownRef.current = true
      toast.info(t('Voice search stopped after 5 seconds of silence.'))
    }
    recognition.stop()
  }

  function resetVoiceSearchSilenceTimeout(recognition: VoiceSearchRecognition) {
    clearVoiceSearchSilenceTimeout()
    voiceSearchSilenceTimeoutRef.current = setTimeout(() => {
      voiceSearchSilenceTimeoutRef.current = null
      if (voiceSearchRecognitionRef.current !== recognition || voiceSearchStopRequestedRef.current) return
      stopVoiceSearch(true)
    }, 5000)
  }

  useEffect(() => () => {
    clearVoiceSearchSilenceTimeout()
    const recognition = voiceSearchRecognitionRef.current
    voiceSearchRecognitionRef.current = null
    voiceSearchStopRequestedRef.current = true
    recognition?.abort()
  }, [])

  async function toggleVoiceSearch() {
    const activeRecognition = voiceSearchRecognitionRef.current
    if (activeRecognition) {
      stopVoiceSearch()
      return
    }

    const Recognition = getVoiceSearchRecognitionConstructor()
    if (!Recognition) {
      const message = t('Voice search is not supported in this browser. You can still type your search.')
      setVoiceSearchError(message)
      toast.error(message)
      return
    }

    // Prime microphone permission on mobile browsers, where SpeechRecognition
    // may otherwise report "not-allowed" even after the user granted access.
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        stream.getTracks().forEach((track) => track.stop())
      } catch (error) {
        const blocked = error instanceof DOMException
          && (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError' || error.name === 'SecurityError')
        const message = blocked
          ? t('Microphone access is blocked. Follow the steps to allow it, then try again.')
          : t('We could not access a microphone. Check your device, then try again.')
        setVoiceSearchError(message)
        setMicBlocked(blocked)
        toast.error(message)
        return
      }
    }

    const recognition = new Recognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = 'en-PH'
    voiceSearchSourceTabRef.current = activeTabRef.current
    voiceSearchStopRequestedRef.current = false
    voiceSearchSilenceNoticeShownRef.current = false
    recognition.onstart = () => {
      if (voiceSearchRecognitionRef.current !== recognition || voiceSearchStopRequestedRef.current) return
      setVoiceSearchError(null)
      setIsVoiceSearching(true)
      resetVoiceSearchSilenceTimeout(recognition)
    }
    recognition.onresult = (event) => {
      if (voiceSearchRecognitionRef.current !== recognition) return
      const spokenQuery = normalizeVoiceSearchQuery(event.results)
      if (!spokenQuery) return
      if (!voiceSearchStopRequestedRef.current) resetVoiceSearchSilenceTimeout(recognition)
      const lastResult = event.results[event.results.length - 1]
      applySearchQuery(spokenQuery, voiceSearchSourceTabRef.current, lastResult[0].isFinal)
    }
    recognition.onerror = (event) => {
      if (voiceSearchRecognitionRef.current !== recognition) return
      clearVoiceSearchSilenceTimeout()
      voiceSearchRecognitionRef.current = null
      voiceSearchStopRequestedRef.current = false
      setIsVoiceSearching(false)
      if (event.error === 'no-speech') {
        if (!voiceSearchSilenceNoticeShownRef.current) {
          voiceSearchSilenceNoticeShownRef.current = true
          toast.info(t('Voice search stopped after 5 seconds of silence.'))
        }
        return
      }
      if (event.error !== 'aborted') {
        const message = getVoiceSearchErrorMessage(event.error)
        setVoiceSearchError(message)
        toast.error(message)
      }
    }
    recognition.onend = () => {
      if (voiceSearchRecognitionRef.current !== recognition) return
      clearVoiceSearchSilenceTimeout()
      voiceSearchRecognitionRef.current = null
      voiceSearchStopRequestedRef.current = false
      setIsVoiceSearching(false)
    }
    voiceSearchRecognitionRef.current = recognition

    setVoiceSearchError(null)
    setIsVoiceSearching(true)
    try {
      recognition.start()
    } catch (error) {
      clearVoiceSearchSilenceTimeout()
      if (voiceSearchRecognitionRef.current === recognition) {
        voiceSearchRecognitionRef.current = null
      }
      voiceSearchStopRequestedRef.current = false
      setIsVoiceSearching(false)
      const message = error instanceof DOMException && error.name === 'NotAllowedError'
        ? getVoiceSearchErrorMessage('not-allowed')
        : getVoiceSearchErrorMessage('start-failed')
      setVoiceSearchError(message)
      toast.error(message)
    }
  }

  const jobSearchParams = isLive('gigs') ? {
    q: gigsQuery,
    category,
    ...filters,
    maxKm: gigKm ?? undefined,
    sort: nearest ? 'nearest' : undefined,
    saved: savedOn('gigs') || undefined,
  } : null
  const jobCandidateParams = jobSearchParams && gigsQuery ? { ...jobSearchParams, q: '' } : null
  const jobFallbackParams = isLive('gigs') && gigsQuery ? { q: '', size: 50, saved: savedOn('gigs') || undefined } : null
  const { data, isLoading: jobSearchLoading, isValidating: jobsValidating, error: jobSearchError } = useJobSearch(jobSearchParams, { keepPreviousData: false })
  const {
    data: jobCandidateData,
    isLoading: jobCandidatesLoading,
    error: jobCandidatesError,
  } = useJobSearch(jobCandidateParams, { keepPreviousData: false })
  const {
    data: jobFallbackData,
    isLoading: jobFallbackLoading,
    error: jobFallbackError,
  } = useJobSearch(jobFallbackParams, { keepPreviousData: false })

  // The server caps a page at 50, so older gigs beyond page 0 need an explicit fetch.
  const [moreGigs, setMoreGigs] = useState<JobPostDTO[]>([])
  const [moreGigsPages, setMoreGigsPages] = useState(0)
  const [loadingMoreGigs, setLoadingMoreGigs] = useState(false)
  useEffect(() => {
    setMoreGigs([])
    setMoreGigsPages(0)
  }, [gigsQuery, category, JSON.stringify(filters), gigKm, nearest, savedTabs.gigs])
  const jobTotalPages = data?.totalPages ?? 1
  const hasMoreGigs = Boolean(jobSearchParams) && moreGigsPages + 1 < jobTotalPages
  async function loadMoreGigs() {
    if (!jobSearchParams || loadingMoreGigs) return
    setLoadingMoreGigs(true)
    try {
      const next = await api.jobs.search({ ...jobSearchParams, page: moreGigsPages + 1 })
      setMoreGigs((current) => mergeSearchResults(current, next.content))
      setMoreGigsPages((current) => current + 1)
    } catch (cause) {
      toast.error(t('Could not load more gigs'), {
        description: cause instanceof Error ? cause.message : t('Please try again.'),
      })
    } finally {
      setLoadingMoreGigs(false)
    }
  }

  const {
    data: nearbyData,
    isLoading: nearbyLoading,
    isValidating: nearbyValidating,
    error: nearbyError,
  } = useNearbyGigsters(
    isLive('gigsters')
      ? {
          category,
          anyLocation: true,
        }
      : null,
  )
  const {
    data: gigsterFallbackData,
    isLoading: gigsterFallbackLoading,
    error: gigsterFallbackError,
  } = useNearbyGigsters(isLive('gigsters') && gigstersQuery ? { anyLocation: true } : null)
  const merchantSearchParams = isLive('merchant') ? {
      q: storesQuery,
      categories: merchantCategory,
      size: 50,
      saved: savedOn('merchant') || undefined,
    } : null
  const merchantCandidateParams = merchantSearchParams && storesQuery
    ? { ...merchantSearchParams, q: '' }
    : null
  const merchantFallbackParams = isLive('merchant') && storesQuery ? { q: '', size: 50, saved: savedOn('merchant') || undefined } : null
  const {
    data: merchantData,
    isLoading: merchantSearchLoading,
    isValidating: merchantSearchValidating,
    error: merchantSearchError,
  } = useMerchants(merchantSearchParams, { keepPreviousData: false })
  const {
    data: merchantCandidateData,
    isLoading: merchantCandidatesLoading,
    error: merchantCandidatesError,
  } = useMerchants(merchantCandidateParams, { keepPreviousData: false })
  const {
    data: merchantFallbackData,
    isLoading: merchantFallbackLoading,
    error: merchantFallbackError,
  } = useMerchants(merchantFallbackParams, { keepPreviousData: false })

  const serviceSearchParams = isLive('services') ? {
      q: servicesQuery,
      category: serviceCategory,
      size: 50,
      saved: savedOn('services') || undefined,
    } : null
  const serviceCandidateParams = serviceSearchParams && servicesQuery
    ? { ...serviceSearchParams, q: '' }
    : null
  const serviceFallbackParams = isLive('services') && servicesQuery ? { q: '', size: 50, saved: savedOn('services') || undefined } : null
  const {
    data: serviceData,
    isLoading: serviceSearchLoading,
    isValidating: serviceSearchValidating,
    error: serviceSearchError,
  } = useServiceProviders(serviceSearchParams, { keepPreviousData: false })
  const {
    data: serviceCandidateData,
    isLoading: serviceCandidatesLoading,
    error: serviceCandidatesError,
  } = useServiceProviders(serviceCandidateParams, { keepPreviousData: false })
  const {
    data: serviceFallbackData,
    isLoading: serviceFallbackLoading,
    error: serviceFallbackError,
  } = useServiceProviders(serviceFallbackParams, { keepPreviousData: false })

  const propertySearchParams = isLive('properties') ? {
      q: staysQuery,
      type: propertyFilters.type,
      checkIn: propertyFilters.checkIn || undefined,
      checkOut: propertyFilters.checkOut || undefined,
      guests: propertyFilters.guests > 1 ? propertyFilters.guests : undefined,
      size: 50,
      saved: savedOn('properties') || undefined,
    } : null
  const {
    data: propertyData,
    isLoading: propertySearchLoading,
    error: propertiesError,
  } = useProperties(propertySearchParams, { keepPreviousData: false })
  // The same filters without the text, so a near miss (a typo, "upaya_" for "Upaya") still finds the place.
  const { data: propertyCandidateData, isLoading: propertyCandidatesLoading } = useProperties(
    propertySearchParams && staysQuery ? { ...propertySearchParams, q: '' } : null, { keepPreviousData: false })
  const propertiesLoading = propertySearchLoading || propertyCandidatesLoading
  const propertySearchResults = useMemo(() => filterAndRankSearchResults(
    mergeSearchResults(propertyData?.content ?? [], propertyCandidateData?.content ?? []),
    staysQuery,
    (p) => [p.name, p.description, p.barangay, p.city],
  ), [propertyData?.content, propertyCandidateData?.content, staysQuery])
  const propertyResults = propertySearchResults.items
  const nearProperties = applyPropertyFilters(onlySaved(propertyResults, savedOn('properties'), 'PROPERTY', favorites), propertyFilters).filter((p) => withinKm(pinKm(home, p), home ? propertyFilters.maxKm : null))
  const visibleProperties = propertyFilters.sort === 'NEAREST' ? nearestFirst(nearProperties, (p) => pinKm(home, p)) : nearProperties
  const propertiesNotice = visibleProperties.length > 0 ? getSearchNotice(propertySearchResults.mode, staysQuery, 'stays') : null

  const gigsters = nearbyData?.gigsters ?? NO_GIGSTERS
  const merchantSearchResults = useMemo(() => filterAndRankSearchResults(
    mergeSearchResults(merchantData?.content ?? [], merchantCandidateData?.content ?? []),
    storesQuery,
    (merchant) => [
      merchant.name,
      merchant.tagline,
      merchant.barangay,
      merchant.city,
      ...(merchant.categories ?? []).flatMap((category) => [category, MERCHANT_CATEGORY_LABELS[category]]),
      ...(merchant.products ?? []).flatMap((product) => [product.name, product.description]),
    ],
    merchantFallbackData?.content ?? [],
  ), [merchantCandidateData?.content, merchantData?.content, merchantFallbackData?.content, storesQuery])
  const nearStores = onlySaved(merchantSearchResults.items, savedOn('merchant'), 'MERCHANT', favorites).filter((m) => withinKm(pinKm(home, m), merchantKm))
  // The server already sends the nearest stores first; a search ranks by match unless Nearest first is on.
  const merchants = nearest ? nearestFirst(nearStores, (m) => pinKm(home, m)) : nearStores
  const merchantsLoading = merchantSearchLoading || merchantCandidatesLoading ||
    (Boolean(storesQuery) && !['exact', 'closest'].includes(merchantSearchResults.mode) && merchantFallbackLoading)
  const merchantsError = merchantSearchError ?? merchantCandidatesError ??
    (Boolean(storesQuery) && !['exact', 'closest'].includes(merchantSearchResults.mode) ? merchantFallbackError : undefined)
  const merchantsNotice = getSearchNotice(merchantSearchResults.mode, storesQuery, 'stores')
  const providerSearchResults = useMemo(() => filterAndRankSearchResults(
    mergeSearchResults(serviceData?.content ?? [], serviceCandidateData?.content ?? []),
    servicesQuery,
    (provider) => [
      provider.name,
      provider.bio,
      provider.barangay,
      provider.city,
      provider.category,
      SERVICE_CATEGORY_LABELS[provider.category],
      ...(provider.packages ?? []).flatMap((servicePackage) => [
        servicePackage.name,
        servicePackage.description,
        servicePackage.estimatedDuration,
      ]),
    ],
    serviceFallbackData?.content ?? [],
  ), [servicesQuery, serviceCandidateData?.content, serviceData?.content, serviceFallbackData?.content])
  const nearProviders = onlySaved(providerSearchResults.items, savedOn('services'), 'SERVICE', favorites).filter((p) => withinKm(p.distanceKm, serviceKm))
  const providers = nearest ? nearestFirst(nearProviders, (p) => p.distanceKm) : nearProviders
  const servicesLoading = serviceSearchLoading || serviceCandidatesLoading ||
    (Boolean(servicesQuery) && !['exact', 'closest'].includes(providerSearchResults.mode) && serviceFallbackLoading)
  const servicesError = serviceSearchError ?? serviceCandidatesError ??
    (Boolean(servicesQuery) && !['exact', 'closest'].includes(providerSearchResults.mode) ? serviceFallbackError : undefined)
  const servicesNotice = getSearchNotice(providerSearchResults.mode, servicesQuery, 'services')

  const jobSearchResults = useMemo(() => filterAndRankSearchResults(
    mergeSearchResults(data?.content ?? [], moreGigs, jobCandidateData?.content ?? []),
    gigsQuery,
    (job) => [
      job.title,
      job.description,
      job.category,
      CATEGORY_LABELS[job.category],
      job.barangay,
      job.city,
      job.landmark,
      job.sourceType,
      ...(job.orderItems?.flatMap((item) => [item.productName, item.notes]) ?? []),
    ],
    jobFallbackData?.content ?? [],
  ), [data?.content, moreGigs, jobCandidateData?.content, jobFallbackData?.content, gigsQuery])
  const nearGigs = onlySaved(jobSearchResults.items, savedOn('gigs'), 'GIG', favorites).filter((j) => withinKm(j.distanceKm, gigKm))
  const jobs = nearest ? nearestFirst(nearGigs, (j) => j.distanceKm) : nearGigs
  const gigsLoading = jobSearchLoading || jobCandidatesLoading ||
    (Boolean(gigsQuery) && !['exact', 'closest'].includes(jobSearchResults.mode) && jobFallbackLoading)
  const gigsError = jobSearchError ?? jobCandidatesError ??
    (Boolean(gigsQuery) && !['exact', 'closest'].includes(jobSearchResults.mode) ? jobFallbackError : undefined)
  const gigsNotice = getSearchNotice(jobSearchResults.mode, gigsQuery, 'gigs')
  const urgent = urgentOnly(filters.timing)

  const gigsterSearchResults = useMemo(() => {
    const categoryMatches = gigsters.filter((gigster) => !category || gigster.skills.includes(category))
    return filterAndRankSearchResults(
      categoryMatches,
      gigstersQuery,
      (gigster) => [
        gigster.fullName,
        gigster.barangay,
        gigster.city,
        ...gigster.skills.flatMap((skill) => [skill, CATEGORY_LABELS[skill as JobCategory] ?? skill]),
      ],
      gigsterFallbackData?.gigsters ?? [],
    )
  }, [category, gigsters, gigsterFallbackData?.gigsters, gigstersQuery])
  const gigstersLoading = gigstersQuery
    ? !['exact', 'closest'].includes(gigsterSearchResults.mode) && gigsterFallbackLoading
    : nearbyLoading
  const gigstersError = gigstersQuery && !['exact', 'closest'].includes(gigsterSearchResults.mode)
    ? gigsterFallbackError
    : nearbyError
  const gigstersNotice = getSearchNotice(gigsterSearchResults.mode, gigstersQuery, 'gigsters')

  const merchantsEnabled = systemSettings?.merchantsEnabled
  const servicesEnabled = systemSettings?.servicesEnabled
  const ridersEnabled = systemSettings?.ridersEnabled
  // Orders is the approved rider's workspace; applying and approval status live on Profile → Rider Dashboard.
  const { data: myRider, isLoading: myRiderLoading } = useMyPartnerRider()
  const showOrdersTab = canDeliver(myRider)
  useEffect(() => {
    if (tab === 'orders' && !myRiderLoading && !showOrdersTab) selectExploreTab('gigs')
  }, [tab, myRiderLoading, showOrdersTab, selectExploreTab])
  const hasMatches = (mode: string, count: number) => (mode === 'exact' || mode === 'closest' ? count : 0)
  // Orders results live inside OrdersTab, so a search there that names another tab moves on.
  const currentTabMatchCount =
    tab === 'gigs' ? hasMatches(jobSearchResults.mode, jobs.length) :
    tab === 'gigsters' ? hasMatches(gigsterSearchResults.mode, gigsterSearchResults.items.length) :
    tab === 'merchant' ? hasMatches(merchantSearchResults.mode, merchants.length) :
    tab === 'services' ? hasMatches(providerSearchResults.mode, providers.length) :
    tab === 'properties' ? propertyResults.length : 0
  const currentTabLoading =
    tab === 'gigs' ? gigsLoading :
    tab === 'gigsters' ? Boolean(gigstersLoading) :
    tab === 'merchant' ? merchantsLoading :
    tab === 'services' ? servicesLoading :
    tab === 'properties' ? propertiesLoading : false
  useEffect(() => {
    if (!pendingTabIntent) return
    if (pendingTabIntent.sourceTab !== tab) {
      setPendingTabIntent(null)
      return
    }
    if (deferredQuery !== queries[tab] || currentTabLoading) return
    // Same rule as the visible tab list: a tab turned off in System Settings is never a destination.
    const enabledTabs = EXPLORE_TAB_ORDER.filter((id) =>
      (id !== 'merchant' || merchantsEnabled !== false) &&
      (id !== 'services' || servicesEnabled !== false) &&
      (id !== 'orders' || (ridersEnabled !== false && showOrdersTab)) &&
      (id !== 'properties' || systemSettings?.propertiesEnabled !== false))
    const nextTab = resolveSearchTab(tab, pendingTabIntent.intent, currentTabMatchCount, pendingTabIntent.query, enabledTabs)
    setPendingTabIntent(null)
    if (nextTab === tab) return
    const term = searchTermForTab(pendingTabIntent.query, pendingTabIntent.intent)
    setQueries((current) => ({ ...current, [tab]: '', [nextTab]: term }))
    setSearchInputs((current) => ({ ...current, [tab]: '', [nextTab]: term }))
    selectExploreTab(nextTab)
  }, [pendingTabIntent, tab, deferredQuery, queries, currentTabLoading, currentTabMatchCount, selectExploreTab,
    merchantsEnabled, servicesEnabled, ridersEnabled, showOrdersTab, systemSettings?.propertiesEnabled])

  const GLOBAL_MEAN_RATING = gigsters.length
    ? gigsters.reduce((s, g) => s + g.ratingAverage, 0) / gigsters.length
    : 0
  const MIN_RATINGS = 10
  const bayesianRating = (g: NearbyGigsterDTO) => {
    const v = Math.max(g.completedGigs, 1)
    return (v / (v + MIN_RATINGS)) * g.ratingAverage + (MIN_RATINGS / (v + MIN_RATINGS)) * GLOBAL_MEAN_RATING
  }

  const savedGigsters = savedOn('gigsters')
  const filteredGigsters = useMemo(() => onlySaved(gigsterSearchResults.items, savedGigsters, 'GIGSTER', favorites)
    .filter((g) => withinKm(g.distanceKm, gigsterKm))
    .filter((g) => matchesGigsterFilters(g, filters))
    .sort((a, b) => {
      if (gigsterSort === 'nearest') {
        const near = (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity)
        if (near) return near
      }
      if (gigstersQuery) {
        const scoreA = getSearchMatchScore(gigstersQuery, [
          a.fullName, a.barangay, a.city, ...a.skills.flatMap((skill) => [skill, CATEGORY_LABELS[skill as JobCategory] ?? skill]),
        ])?.score ?? 0
        const scoreB = getSearchMatchScore(gigstersQuery, [
          b.fullName, b.barangay, b.city, ...b.skills.flatMap((skill) => [skill, CATEGORY_LABELS[skill as JobCategory] ?? skill]),
        ])?.score ?? 0
        if (scoreA !== scoreB) return scoreB - scoreA
      }
      if (gigsterSort === 'rating') {
        const weightedScore = (g: NearbyGigsterDTO) => ((g.ratingCount * g.ratingAverage) + (10 * 4.5)) / (g.ratingCount + 10)
        const diff = weightedScore(b) - weightedScore(a)
        if (diff !== 0) return diff
        return b.ratingCount - a.ratingCount
      }
      if (gigsterSort === 'completed') {
        if (b.completedGigs !== a.completedGigs) return b.completedGigs - a.completedGigs
        return b.ratingAverage - a.ratingAverage
      }
      const near = Number(isNear(b.distanceKm)) - Number(isNear(a.distanceKm))
      if (near) return near
      const bookable = Number(Boolean(b.services?.length)) - Number(Boolean(a.services?.length))
      if (bookable) return bookable
      const scoreA = bayesianRating(a) * 20 + Math.sqrt(a.completedGigs)
      const scoreB = bayesianRating(b) * 20 + Math.sqrt(b.completedGigs)
      return scoreB - scoreA
    }), [gigsterSearchResults.items, gigsterKm, filters, gigstersQuery, gigsterSort, GLOBAL_MEAN_RATING, savedGigsters, favorites])

  const cardFor = (plain: boolean, kms: (number | null | undefined)[]) => areaCard({ user: user?.role === 'ADMIN' ? null : user, hasHome: home != null, plain, kms })
  const gigsCard = cardFor(nothingChosen([gigsQuery, category, gigKm, savedOn('gigs') || null, ...Object.values(filters)]), jobs.map((j) => j.distanceKm))
  const gigstersCard = cardFor(nothingChosen([gigstersQuery, category, gigsterKm, savedGigsters || null, ...Object.values(filters)]), filteredGigsters.map((g) => g.distanceKm))
  const storeKms = merchants.map((m) => pinKm(home, m))
  const storesCard = cardFor(nothingChosen([storesQuery, merchantCategory, merchantKm, savedOn('merchant') || null]), storeKms)
  const providerKms = providers.map((p) => p.distanceKm)
  const servicesCard = cardFor(nothingChosen([servicesQuery, serviceCategory, serviceKm, savedOn('services') || null]), providerKms)
  const staysCard = cardFor(!staysQuery && !savedOn('properties') && countActivePropertyFilters(propertyFilters) === 0, visibleProperties.map((p) => pinKm(home, p)))

  const exploreTabs: { id: ExploreTab; label: string; Icon: typeof Briefcase }[] = ([
    { id: 'gigs', label: t('Gigs'), Icon: Briefcase },
    { id: 'gigsters', label: t('Gigsters'), Icon: Users },
    { id: 'orders', label: t('Deliveries'), Icon: Package },
    { id: 'merchant', label: t('Stores'), Icon: Store },
    { id: 'services', label: t('Services'), Icon: Wrench },
    { id: 'properties', label: t('Stays'), Icon: Home },
  ] satisfies { id: ExploreTab; label: string; Icon: typeof Briefcase }[]).filter(({ id }) =>
    (id !== 'merchant' || systemSettings?.merchantsEnabled !== false) &&
    (id !== 'services' || systemSettings?.servicesEnabled !== false) &&
    (id !== 'orders' || (systemSettings?.ridersEnabled !== false && showOrdersTab)) &&
    (id !== 'properties' || systemSettings?.propertiesEnabled !== false),
  )

  // Facebook-style header: the upper header slides away while scrolling down and
  // returns only back at the top of the feed; the mode switcher stays pinned.
  const headerRef = useRef<HTMLElement>(null)
  const modeSwitcherRef = useRef<HTMLDivElement>(null)
  /** How far the header slides up: the brand and search rows. */
  const hideDistanceRef = useRef(0)
  const collapseRef = useRef<CollapseState>({ collapsed: false, lastY: 0, downTotal: 0 })
  const headerFocusedRef = useRef(false)
  const tabScrollTopsRef = useRef(savedTabScrollTops)

  // Same as the app: the header slides and fades over the feed and never changes the layout. An attribute, not
  // state, because redrawing every card at the start of the slide made it stutter.
  const syncHeader = () => {
    const header = headerRef.current
    if (!header) return
    const { collapsed, lastY } = collapseRef.current
    header.toggleAttribute('data-hidden', collapsed && !headerFocusedRef.current)
    // Keeps a short feed tall until it is back at the top; dropping it earlier snaps the feed down.
    if (collapsed) header.toggleAttribute('data-room', true)
    else if (lastY <= 0) header.removeAttribute('data-room')
  }
  const setHeaderFocused = (focused: boolean) => {
    headerFocusedRef.current = focused
    syncHeader()
  }

  useLayoutEffect(() => {
    const header = headerRef.current
    const switcher = modeSwitcherRef.current
    if (!header || !switcher?.parentElement) return
    const top = switcher.parentElement
    const measure = () => {
      // The top padding (status-bar inset) stays on screen when the header hides.
      hideDistanceRef.current = Math.max(0, switcher.offsetTop - PINNED_SWITCHER_GAP - parseFloat(getComputedStyle(top).paddingTop))
      header.style.setProperty('--header-hide', `${hideDistanceRef.current}px`)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(top)
    return () => observer.disconnect()
  }, [])

  // After a tab switch with the header hidden, only a deliberate pull-down may reveal it:
  // scroll restoration and short-content clamping must not.
  const revealLockedRef = useRef(false)
  const isSwipingRef = useRef(false)
  useEffect(() => {
    const scroller = headerRef.current?.closest('main')
    if (!scroller) return
    let frame = 0
    let touchStart: { x: number; y: number } | null = null
    collapseRef.current.lastY = scroller.scrollTop
    // Tab switches place the scroll themselves; browser anchoring would move it again.
    const previousAnchor = scroller.style.overflowAnchor
    scroller.style.overflowAnchor = 'none'
    const update = () => {
      frame = 0
      const y = scroller.scrollTop
      // Sideways swipes and post-switch scroll jumps never move the header.
      if (isSwipingRef.current || revealLockedRef.current) {
        collapseRef.current = { ...collapseRef.current, lastY: y, downTotal: 0 }
        return
      }
      tabScrollTopsRef.current[activeTabRef.current] = y
      const hide = hideDistanceRef.current
      const next = nextCollapse(collapseRef.current, y, hide)
      // A short feed cannot scroll past the space the hidden header leaves.
      if (next.collapsed && !collapseRef.current.collapsed && !canCollapseHeader(scroller.scrollHeight - scroller.clientHeight, hide, NEAR_TOP)) next.collapsed = false
      collapseRef.current = next
      syncHeader()
    }
    // Pulling down or wheeling up at the top reveals the header even when the feed can't scroll further.
    const pullAtTop = () => {
      if (!collapseRef.current.collapsed || scroller.scrollTop > NEAR_TOP + hideDistanceRef.current) return
      collapseRef.current = { ...collapseRef.current, collapsed: false }
      syncHeader()
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0]
      touchStart = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null
      isSwipingRef.current = false
    }
    const onTouchMove = (event: TouchEvent) => {
      if (!touchStart) return
      const touch = event.touches[0]
      const dx = Math.abs(touch.clientX - touchStart.x)
      const dy = touch.clientY - touchStart.y
      if (!isSwipingRef.current && dx > HEADER_SCROLL_THRESHOLD && dx > Math.abs(dy)) isSwipingRef.current = true
      if (isSwipingRef.current || Math.abs(dy) <= dx) return
      // The user is scrolling now, so later scroll events are theirs, not tab-switch restoration.
      revealLockedRef.current = false
      // Finger dragging down = pulling the feed toward the top.
      if (dy > HEADER_PULL_THRESHOLD) pullAtTop()
    }
    const onTouchEnd = () => {
      touchStart = null
      isSwipingRef.current = false
      collapseRef.current.lastY = scroller.scrollTop
    }
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
      revealLockedRef.current = false
      if (event.deltaY < 0) pullAtTop()
    }
    scroller.addEventListener('scroll', onScroll, { passive: true })
    scroller.addEventListener('touchstart', onTouchStart, { passive: true })
    scroller.addEventListener('touchmove', onTouchMove, { passive: true })
    scroller.addEventListener('touchend', onTouchEnd, { passive: true })
    scroller.addEventListener('touchcancel', onTouchEnd, { passive: true })
    scroller.addEventListener('wheel', onWheel, { passive: true })
    return () => {
      scroller.removeEventListener('scroll', onScroll)
      scroller.removeEventListener('touchstart', onTouchStart)
      scroller.removeEventListener('touchmove', onTouchMove)
      scroller.removeEventListener('touchend', onTouchEnd)
      scroller.removeEventListener('touchcancel', onTouchEnd)
      scroller.removeEventListener('wheel', onWheel)
      scroller.style.overflowAnchor = previousAnchor
      cancelAnimationFrame(frame)
    }
  }, [])

  // The page follows the finger: the feed and its categories + pills are two strips that move together, straight on the
  // DOM (no redraw per move). The current tab stays in the normal flow; its neighbours wait one page to each side.
  const feedStripRef = useRef<HTMLDivElement>(null)
  const subStripRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ x: number; y: number; dx: number; dy: number; at: number; vx: number; active: boolean } | null>(null)
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const paneOf = (strip: HTMLElement | null, id: ExploreTab) => strip?.querySelector<HTMLElement>(`:scope > [data-pane="${id}"]`)
  const tabIndex = exploreTabs.findIndex(({ id }) => id === tab)
  const neighbourOf = (dir: number) => exploreTabs[tabIndex + dir]?.id
  const nearbyTabs = [neighbourOf(-1), tab, neighbourOf(1)].filter((id) => id !== undefined)
  const nearbyKey = nearbyTabs.join()
  useEffect(() => {
    if (navigator.maxTouchPoints === 0) return
    const timer = setTimeout(() => startTransition(() => setReadyTabs(nearbyKey.split(',') as ExploreTab[])), NEIGHBOUR_DELAY_MS)
    return () => clearTimeout(timer)
  }, [nearbyKey])
  useEffect(() => () => { if (settleTimerRef.current) clearTimeout(settleTimerRef.current) }, [])

  const moveStrips = (x: number, ms = 0) => {
    for (const strip of [feedStripRef.current, subStripRef.current]) {
      if (!strip) continue
      strip.style.transition = ms ? `transform ${ms}ms ease-out` : 'none'
      strip.style.transform = `translate3d(${x}px, 0, 0)`
    }
  }
  function resetStrips() {
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current)
    settleTimerRef.current = null
    dragRef.current = null
    for (const strip of [feedStripRef.current, subStripRef.current]) strip?.removeAttribute('style')
    if (feedStripRef.current?.parentElement) feedStripRef.current.parentElement.style.minHeight = ''
    feedStripRef.current?.querySelectorAll<HTMLElement>(':scope > [data-pane]').forEach((pane) => { pane.style.top = '' })
  }
  /** Lines the waiting feeds up with where they will be after the switch, so nothing jumps when they take over. */
  const placeNeighbours = () => {
    const scroller = headerRef.current?.closest('main')
    const clip = feedStripRef.current?.parentElement
    if (!scroller || !clip) return
    const { collapsed } = collapseRef.current
    const subHeight = paneOf(subStripRef.current, tab)?.offsetHeight ?? 0
    const top = scroller.scrollTop
    const feedTop = headerRef.current?.offsetHeight ?? 0
    const bottomPad = parseFloat(getComputedStyle(scroller).paddingBottom)
    for (const id of [neighbourOf(-1), neighbourOf(1)]) {
      const pane = id && paneOf(feedStripRef.current, id)
      if (!id || !pane) continue
      const nextSub = paneOf(subStripRef.current, id)?.offsetHeight ?? 0
      const height = Math.max(pane.offsetHeight, collapsed ? window.innerHeight : 0)
      const max = Math.max(0, feedTop + nextSub - subHeight + height + bottomPad - scroller.clientHeight)
      const nextTop = Math.min(max, pageOffset(tabScrollTopsRef.current[id] ?? 0, collapsed, gapOf(nextSub)))
      pane.style.top = `${top - nextTop + nextSub - subHeight}px`
    }
    // A short feed must not cut off a longer one next to it.
    clip.style.minHeight = `${top + scroller.clientHeight + parseFloat(getComputedStyle(clip).paddingTop)}px`
  }
  // A swipe that starts before the neighbours were ready draws them first.
  useLayoutEffect(() => {
    if (dragRef.current?.active) placeNeighbours()
  }, [readyTabs])

  const settleSwipe = (dir: -1 | 0 | 1) => {
    const next = dir === 0 ? undefined : neighbourOf(dir)
    const ms = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : SWIPE_SETTLE_MS
    dragRef.current = null
    moveStrips(next ? -dir * (feedStripRef.current?.offsetWidth ?? 0) : 0, ms)
    // A tab tapped during the slide wins: its switch clears this timer.
    settleTimerRef.current = setTimeout(() => {
      settleTimerRef.current = null
      if (next) selectExploreTab(next, true)
      else resetStrips()
    }, ms)
  }

  // Each tab keeps its own scroll position; a hidden header stays hidden across switches.
  /** The empty space a hidden header leaves above a feed: the slid-away rows plus that tab's categories and pills. */
  const gapOf = (subHeight: number) => hideDistanceRef.current + subHeight
  const isFirstTabRenderRef = useRef(true)
  useLayoutEffect(() => {
    const scroller = headerRef.current?.closest('main')
    if (!scroller) return
    if (isFirstTabRenderRef.current) {
      // Back from a detail page: return to where this tab was left (header starts expanded).
      isFirstTabRenderRef.current = false
      scroller.scrollTop = tabScrollTopsRef.current[tab] ?? 0
    } else {
      const { collapsed } = collapseRef.current
      if (collapsed) revealLockedRef.current = true
      else headerRef.current?.removeAttribute('data-room')
      resetStrips()
      scroller.scrollTop = pageOffset(tabScrollTopsRef.current[tab] ?? 0, collapsed, gapOf(paneOf(subStripRef.current, tab)?.offsetHeight ?? 0))
    }
    collapseRef.current = { ...collapseRef.current, lastY: scroller.scrollTop, downTotal: 0 }
  }, [tab])

  // Background refresh of cached feeds only (never during the first paint).
  const feedUpdating =
    tab === 'gigs' ? jobsValidating && Boolean(data)
      : tab === 'gigsters' ? nearbyValidating && Boolean(nearbyData)
        : tab === 'merchant' ? merchantSearchValidating && Boolean(merchantData)
          : tab === 'orders' ? false
            : serviceSearchValidating && Boolean(serviceData)

  // Background refresh bar appears only when a fetch is slow (e.g. cold start),
  // so fast responses never flash an indicator. It is absolutely placed in the
  // header, so showing it cannot shift the feed.
  const [showUpdating, setShowUpdating] = useState(false)
  useEffect(() => {
    if (!feedUpdating) {
      setShowUpdating(false)
      return
    }
    const timer = setTimeout(() => setShowUpdating(true), 800)
    return () => clearTimeout(timer)
  }, [feedUpdating])

  // A sideways swipe on the feed or the pills changes the tab. `touch-pan-y` leaves sideways moves to us.
  const tabSwipe = {
    onTouchStart: (event: ReactTouchEvent) => {
      if (settleTimerRef.current) return
      const target = event.target as Element
      const touch = event.touches[0]
      // A second finger is a pinch, not a swipe.
      if (event.touches.length > 1) {
        if (dragRef.current?.active) settleSwipe(0)
        dragRef.current = null
        return
      }
      dragRef.current =
        // Portaled modals/drawers bubble through React but live outside this node.
        event.currentTarget.contains(target) &&
        !target.closest('[role="dialog"], [role="alertdialog"]') &&
        !startsInHorizontalScroller(target, event.currentTarget)
          ? { x: touch.clientX, y: touch.clientY, dx: 0, dy: 0, at: event.timeStamp, vx: 0, active: false }
          : null
    },
    onTouchMove: (event: ReactTouchEvent) => {
      const drag = dragRef.current
      if (!drag) return
      const touch = event.touches[0]
      const dx = touch.clientX - drag.x
      const dy = touch.clientY - drag.y
      if (!drag.active) {
        if (Math.abs(dy) > HEADER_SCROLL_THRESHOLD && Math.abs(dy) * 1.2 >= Math.abs(dx)) {
          dragRef.current = null
          return
        }
        if (Math.abs(dx) <= HEADER_SCROLL_THRESHOLD || Math.abs(dx) <= Math.abs(dy) * 1.2) return
        drag.active = true
        if (nearbyTabs.some((id) => !isLive(id))) startTransition(() => setReadyTabs(nearbyTabs))
        placeNeighbours()
      }
      const elapsed = event.timeStamp - drag.at
      if (elapsed > 0) drag.vx = (dx - drag.dx) / elapsed
      Object.assign(drag, { dx, dy, at: event.timeStamp })
      moveStrips(dragTranslation(dx, feedStripRef.current?.offsetWidth ?? 0, neighbourOf(dx < 0 ? 1 : -1) !== undefined))
    },
    onTouchEnd: (event: ReactTouchEvent) => {
      const drag = dragRef.current
      dragRef.current = null
      if (!drag?.active) return
      // A finger that rested before letting go is not a flick.
      const vx = event.timeStamp - drag.at > 100 ? 0 : drag.vx
      settleSwipe(swipeTarget(drag.dx, drag.dy, vx, (dir) => neighbourOf(dir) !== undefined))
    },
    onTouchCancel: () => {
      const active = dragRef.current?.active
      dragRef.current = null
      if (active) settleSwipe(0)
    },
  }

  const shownTabs = exploreTabs.map(({ id }) => id).filter((id) => id === tab || (readyTabs.includes(id) && nearbyTabs.includes(id)))
  if (!shownTabs.includes(tab)) shownTabs.push(tab)
  const paneSide = (id: ExploreTab) => id === tab ? undefined : { left: `${(exploreTabs.findIndex((x) => x.id === id) - tabIndex) * 100}%` }
  // A feed is redrawn only when what it shows changes: not when a swipe lands on it, and not on every key typed in the
  // search box. Anything new that a feed below reads must be added to `shows`.
  const drawnFeedsRef = useRef(new Map<ExploreTab, { shows: unknown[]; feed: ReactNode }>())
  const feedOf = (id: ExploreTab, draw: () => ReactNode) => {
    const shows = [
      deferredQueries[id], user, isAuthenticated, home?.lat, home?.lng, nearest, category, filters, gigKm, gigsterKm, merchantKm, serviceKm, gigsterSort,
      merchantCategory, serviceCategory, propertyFilters, myApplications, myIdCheck, data, moreGigsPages, loadingMoreGigs,
      jobSearchResults, gigsLoading, gigsError, gigsterSearchResults, gigstersLoading, gigstersError, merchantSearchResults, merchantsLoading,
      merchantsError, providerSearchResults, servicesLoading, servicesError, propertySearchResults, propertiesLoading, propertiesError, savedTabs, favorites,
    ]
    const kept = drawnFeedsRef.current.get(id)
    if (kept && kept.shows.every((value, i) => Object.is(value, shows[i]))) return kept.feed
    const feed = draw()
    drawnFeedsRef.current.set(id, { shows, feed })
    return feed
  }

  return (
    <>
    <PullToRefresh onRefresh={refreshFeeds} className="flex shrink-0 grow flex-col">
      <header
        ref={headerRef}
        // Search input or keyboard focus keeps it open; focus restored after closing a dialog does not.
        onFocus={(event) => {
          setHeaderFocused(event.target.id === 'explore-search' || event.target.matches(':focus-visible'))
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHeaderFocused(false)
        }}
        className="group/header peer/header pointer-events-none sticky top-0 z-30 transition-transform duration-250 ease-in-out data-hidden:-translate-y-(--header-hide) motion-reduce:transition-none"
      >
        <div className="pointer-events-auto relative flex flex-col gap-2 bg-background px-4 pt-[env(safe-area-inset-top)]">
        <div className="flex h-12 shrink-0 items-center justify-between gap-2">
          <Link
            to="/explore"
            aria-label={t('wegotcha home')}
            className="shrink-0 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <BrandLogo size="sm" />
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            {user ? (
              <>
                <GigCoinBadge showLabel={true} className="min-w-0" />
                <Link to={user.role === 'ADMIN' ? '/profile' : '/profile/preview'} aria-label={user.role === 'ADMIN' ? t('Your profile') : t('See how clients see me')} className="shrink-0 rounded-full">
                  <UserAvatar user={user} />
                </Link>
              </>
            ) : (
              <Link
                to="/login"
                className="shrink-0 rounded-full bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-[var(--accent-primary)]/85"
              >
                {t('Log in')}
              </Link>
            )}
          </div>
        </div>
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <form
              className="relative min-w-0"
              onSubmit={(event) => {
                event.preventDefault()
                applySearchQuery(query, tab, true)
              }}
            >
              <label htmlFor="explore-search" className="sr-only">{t('Search gigs')}</label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
               <Input
                id="explore-search"
                type="search"
                value={query}
                maxLength={500}
                spellCheck={false}
                onChange={(e) => {
                  setVoiceSearchError(null)
                  applySearchQuery(e.target.value, tab)
                }}
                placeholder={
                  isVoiceSearching ? t('Listening...') :
                  tab === 'gigs' ? t('Search linis, tutor, raket...') :
                  tab === 'gigsters' ? t('Search gigsters...') :
                  tab === 'merchant' ? t('Search stores and products...') :
                  tab === 'properties' ? t('Search places to stay...') :
                  tab === 'orders' ? t('Search stores or addresses...') : t('Search service providers...')
                }
                className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-card pl-10 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
              <FeatureTutorialModal
                tutorialId="voice-search"
                title={t('Voice Search')}
                description={t('Find local results by speaking naturally.')}
                steps={VOICE_SEARCH_TUTORIAL_STEPS}
                autoShow
                triggerLabel=""
                triggerAriaLabel={t('How voice search works')}
                triggerIcon={HelpCircle}
                triggerClassName="absolute top-1/2 right-11 z-10 h-9 w-9 min-h-[36px] min-w-[36px] -translate-y-1/2 rounded-lg border border-border bg-card p-0 text-muted-foreground hover:bg-muted hover:text-foreground"
              />
               <div className="absolute top-1/2 right-1 -translate-y-1/2 flex shrink-0 items-center gap-1">
                {query && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-lg"
                    aria-label={t('Clear search')}
                    className="min-h-[36px] min-w-[36px] shrink-0 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                    onClick={() => applySearchQuery('', tab)}
                  >
                    <X className="size-4.5" aria-hidden="true" />
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-lg"
                  aria-label={isVoiceSearching ? t('Stop voice search') : t('Start voice search')}
                  aria-pressed={isVoiceSearching}
                  aria-describedby="explore-voice-search-status"
                  title={isVoiceSearching ? t('Stop voice search') : voiceSearchError ?? t('Start voice search')}
                  className={cn(
                    'relative min-h-[36px] min-w-[36px] rounded-lg',
                    isVoiceSearching
                      ? 'border-2 border-destructive bg-destructive text-white shadow-md shadow-destructive/25 ring-4 ring-destructive/30 hover:bg-destructive/90'
                      : voiceSearchError
                        ? 'border border-destructive bg-destructive/10 text-destructive ring-1 ring-destructive/30 hover:bg-destructive/20'
                        : 'border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                  onClick={toggleVoiceSearch}
                >
                  <Mic className="size-4.5" aria-hidden="true" />
                  {isVoiceSearching && (
                    <span
                      className="absolute top-1 right-1 size-2 animate-pulse rounded-full bg-white ring-2 ring-white/40"
                      aria-hidden="true"
                    />
                  )}
                </Button>
              </div>
              <span id="explore-voice-search-status" className="sr-only" role="status" aria-live="polite">
                {isVoiceSearching ? t('Listening for a search query') : voiceSearchError ?? ''}
              </span>
              <MicPermissionDialog open={micBlocked} onOpenChange={setMicBlocked} onRetry={() => void toggleVoiceSearch()} />
            </form>
          </div>
          {tab === 'orders' ? null : tab === 'properties' ? (
            <div className="shrink-0">
              <PropertyFilterButton filters={propertyFilters} onChange={setPropertyFilters} todayKey={todayKey} />
            </div>
          ) : <div className="shrink-0">
            <FilterButton
              filters={filters}
              onChange={setFilters}
              mode={tab === 'merchant' || tab === 'services' ? 'catalog' : tab}
              maxKm={tab === 'gigsters' ? gigsterKm : tab === 'merchant' ? merchantKm : tab === 'services' ? serviceKm : gigKm}
              onMaxKmChange={tab === 'gigsters' ? setGigsterKm : tab === 'merchant' ? setMerchantKm : tab === 'services' ? setServiceKm : setGigKm}
              category={category}
              onCategoryChange={setCategory}
            />
          </div>}
        </div>
        <div
          ref={modeSwitcherRef}
          className="-mx-4 grid border-b border-border px-4"
          style={{ gridTemplateColumns: `repeat(${exploreTabs.length}, minmax(0, 1fr))` }}
        >
          {exploreTabs.map(({ id, label, Icon }) => {
            const active = tab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => selectExploreTab(id)}
                aria-pressed={active}
                className={cn(
                  'group relative flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-1 px-0 pt-1 pb-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                  active ? 'text-[var(--accent-ink)]' : 'text-muted-foreground',
                )}
              >
                <span
                  className={cn(
                    'flex size-7 items-center justify-center rounded-[0.6rem] transition-[background-color,color,transform,scale,box-shadow] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none',
                    active
                      ? 'bg-[var(--accent-soft)] shadow-[inset_0_1px_0_rgb(255_255_255/0.7)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]'
                      : 'group-hover:bg-muted group-hover:text-foreground group-active:scale-90',
                  )}
                >
                  <Icon className="size-5 shrink-0" strokeWidth={active ? 2 : 1.6} aria-hidden="true" />
                </span>
                <span
                  className={cn(
                    'w-full truncate text-center text-[10px] leading-none tracking-[-0.02em] transition-colors duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none',
                    active ? 'font-bold' : 'font-medium',
                  )}
                >
                  {label}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute bottom-0 left-1/2 h-[2.5px] w-6 -translate-x-1/2 origin-center rounded-t-full bg-[var(--accent-primary)] transition-[opacity,scale] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ',
                    active ? 'scale-x-100 opacity-100' : 'scale-x-50 opacity-0',
                  )}
                />
              </button>
            )
          })}
        </div>
        {showUpdating ? (
          <span
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 animate-pulse bg-primary/70"
          >
            <span className="sr-only">{t('Updating…')}</span>
          </span>
        ) : null}
        </div>
        <div className="pointer-events-none overflow-x-clip transition-opacity duration-250 ease-in-out group-data-hidden/header:opacity-0 motion-reduce:transition-none">
        <div ref={subStripRef} className="relative">
        {shownTabs.map((id) => {
          const pillsOf = pillTabOf(id)
          return (
        <div key={id} data-pane={id} inert={id !== tab} style={paneSide(id)} className={cn('pointer-events-auto flex flex-col gap-2 bg-background px-4 py-2 group-data-hidden/header:pointer-events-none', id !== tab && 'absolute top-0 w-full')}>
        {id === 'gigs' || id === 'gigsters' ? (
          <CategoryPills value={category} onChange={setCategory} />
        ) : id === 'merchant' ? (
          <CatalogCategoryPills
            value={merchantCategory}
            labels={MERCHANT_CATEGORY_LABELS}
            categories={MERCHANT_CATEGORIES}
            onChange={(value) => setMerchantCategory(Array.isArray(value) ? value : undefined)}
            multi={true}
          />
        ) : id === 'services' ? (
          <CatalogCategoryPills
            value={serviceCategory}
            labels={SERVICE_CATEGORY_LABELS}
            categories={SERVICE_CATEGORIES}
            onChange={(value) => setServiceCategory(Array.isArray(value) ? value[0] : value)}
          />
        ) : id === 'properties' ? (
          <CatalogCategoryPills
            value={propertyFilters.type}
            labels={PROPERTY_TYPE_LABELS}
            categories={PROPERTY_TYPES}
            onChange={(value) => setPropertyFilters((f) => ({ ...f, type: Array.isArray(value) ? value[0] : value }))}
          />
        ) : id === 'orders' ? (
          <OrdersPaymentChips value={orderPayment} onChange={setOrderPayment} />
        ) : null}
        {pillsOf ? (
          <div {...tabSwipe} className="touch-pan-y touch-pinch-zoom">
            <ExplorePillToggle
              tab={pillsOf}
              value={id === tab ? pill : 'all'}
              onChange={setPill}
              hideIncoming={hidesIncoming(id)}
              badge={pillsOf === 'gigs' ? { incoming: offersAwaitingMe } : pillsOf === 'properties' ? { incoming: staysAwaitingOwner, mine: staysAwaitingGuest } : undefined}
            />
          </div>
        ) : null}
        </div>
          )
        })}
        </div>
        </div>
      </header>

      <div
        // Room to scroll past the space a hidden header leaves, also on a short feed. Fills the page, so a swipe below a short feed works too.
        // Starts 4rem higher, behind the header: a tab without pills has a shorter header, and its feed must not be cut off mid-swipe.
        className="relative -mt-16 shrink-0 grow touch-pan-y touch-pinch-zoom overflow-clip pt-16 peer-data-room/header:min-h-[calc(100dvh+4rem)]"
        {...tabSwipe}
      >
      <div ref={feedStripRef} className="relative">
      {shownTabs.map((id) => (
      <div
        key={id}
        data-pane={id}
        inert={id !== tab}
        style={paneSide(id)}
        className={cn(
          'flex flex-col',
          id !== tab && 'absolute top-0 w-full',
          id === tab && tabEnterFrom && 'animate-in fade-in duration-200 ease-out motion-reduce:animate-none',
          id === tab && tabEnterFrom === 'right' && 'slide-in-from-right-6',
          id === tab && tabEnterFrom === 'left' && 'slide-in-from-left-6',
        )}
      >
      <div
        key={!pillTabOf(id) ? 'single' : id === tab ? pill : 'all'}
        className={cn(
          id === tab && pillEnterFrom && 'animate-in fade-in duration-300 ease-out motion-reduce:animate-none',
          id === tab && pillEnterFrom === 'right' && 'slide-in-from-right-8',
          id === tab && pillEnterFrom === 'left' && 'slide-in-from-left-8',
        )}
      >
      {id === tab && pillTab && pill !== 'all' ? (
        <ExploreMineView tab={pillTab} pill={pill} />
      ) : id === 'orders' && id === tab ? (
        <OrdersTab query={deferredQuery.trim()} payment={orderPayment} />
      ) : id === 'orders' ? (
          // The rider's page asks for a location and shows alerts, so it only starts once it is open.
          <div className="flex flex-col gap-3 px-4 pt-4"><JobCardSkeleton /><JobCardSkeleton /></div>
      ) : feedOf(id, () => id === 'gigs' ? (
        <section aria-labelledby="feed-heading" className="flex flex-col gap-3 px-4 pt-5">
          {gigsLoading || gigsError ? null : <AreaCard card={gigsCard} kind="gigs" />}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="feed-heading" className="shrink-0 text-[15px] font-bold whitespace-nowrap tracking-tight">
              {gigsLoading
                ? t('Finding gigs...')
                : jobs.length === 1
                  ? t('1 gig')
                  : t('{0} gigs', jobs.length)}
            </h2>
            <div className="flex flex-wrap gap-2">
              <SavedChip on={savedOn('gigs')} onChange={(on) => setSavedTabs((tabs) => ({ ...tabs, gigs: on }))} />
              <ToggleChip on={urgent} icon={Zap} label={t('Urgent')} onClick={() => setFilters((f) => ({ ...f, timing: toggleUrgent(f.timing) }))} />
              <NearestChip on={nearest} onChange={setNearestOn} />
            </div>
          </div>

          {gigsNotice && (
            <p role="status" aria-live="polite" className="rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
              {gigsNotice}
            </p>
          )}
          {gigsError && (
            <p role="alert" className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
              {gigsError.message}
            </p>
          )}
          {gigsLoading ? (
            <>
              <JobCardSkeleton />
              <JobCardSkeleton />
              <JobCardSkeleton />
            </>
          ) : jobs.length === 0 && savedOn('gigs') ? (gigsError ? null : <NothingSaved />
          ) : jobs.length === 0 ? (
            gigsError || gigsCard === 'empty' ? null : <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
              <SearchX className="size-8 text-muted-foreground" aria-hidden="true" />
              <p className="font-semibold">{t('No gigs match yet')}</p>
              <p className="text-sm text-muted-foreground">{gigKm != null ? nothingNear(gigKm) : urgent ? t('No urgent gigs here now. Tap Urgent again to see all gigs.') : t('Try another category, or post your own.')}</p>
            </div>
          ) : (
            <>
              <ul className="flex flex-col gap-3 pb-4">
                {jobs.map((job) => (
                  <li key={job.id}>
                    <JobCard job={job} apply={applyState(job)} onApply={() => startApply(job)} />
                  </li>
                ))}
              </ul>
              {hasMoreGigs ? (
                <Button
                  variant="outline"
                  className="mx-auto mb-4"
                  onClick={() => void loadMoreGigs()}
                  disabled={loadingMoreGigs}
                >
                  {loadingMoreGigs ? t('Loading…') : t('Load more gigs')}
                </Button>
              ) : null}
            </>
          )}
        </section>
      ) : id === 'gigsters' ? (
        <section aria-labelledby="gigsters-heading" className="flex flex-col gap-3 px-4 pt-4">
          {gigstersLoading || gigstersError ? null : <AreaCard card={gigstersCard} kind="gigsters" />}
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="gigsters-heading" className="w-full text-base font-extrabold">
              {gigstersLoading
                ? t('Finding gigsters...')
                : filteredGigsters.length === 1
                ? t('1 gigster')
                : t('{0} gigsters', filteredGigsters.length)}
            </h2>
            <SavedChip on={savedOn('gigsters')} onChange={(on) => setSavedTabs((tabs) => ({ ...tabs, gigsters: on }))} />
            <Select
              items={gigsterSorts}
              value={gigsterSort}
              onValueChange={(value) => setGigsterSort((value as GigsterSort) ?? 'recommended')}
            >
              <SelectTrigger aria-label={t('Sort gigsters')} className="h-9 w-auto max-w-[58vw] shrink-0 gap-1.5 rounded-full border-border px-3 text-xs font-semibold data-[size=default]:h-9">
                <ArrowUpDown className="size-3.5" aria-hidden="true" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                {gigsterSorts.map((option) => (
                  <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <GigsterSetupCard />
          {gigstersNotice && (
            <p role="status" aria-live="polite" className="rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
              {gigstersNotice}
            </p>
          )}
          {gigstersError && (
            <p role="alert" className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
              {gigstersError.message}
            </p>
          )}
          {gigstersLoading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">{t('Looking for available gigsters…')}</p>
          ) : filteredGigsters.length === 0 && savedGigsters ? (gigstersError ? null : <NothingSaved />
          ) : filteredGigsters.length === 0 ? (
            gigstersError || gigstersCard === 'empty' ? null : <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
              <SearchX className="size-8 text-muted-foreground" aria-hidden="true" />
              {/* Filters can hide every gigster the search found; say which one it is. */}
              <p className="font-semibold">{gigsters.length > 0 ? t('No gigsters match your filters') : t('No gigsters yet')}</p>
              <p className="text-sm text-muted-foreground">
                {gigsterKm != null ? nothingNear(gigsterKm) : gigsters.length > 0 ? t('Clear a filter or change the category.') : t('Try another category, or check back later.')}
              </p>
            </div>
          ) : (
            <ul className="flex flex-col gap-3 pb-4">
              {filteredGigsters.map((g) => (
                <li key={g.id}>
                  <GigsterCard
                    gigster={g}
                    onOpen={(serviceId) => {
                      setDetailServiceId(serviceId)
                      setDetailGigster(g)
                    }}
                    onInvite={user ? () => setInviteTargetGigster(g) : undefined}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : id === 'merchant' ? (
        <section aria-labelledby="merchant-heading" className="flex flex-col gap-3 px-4 pt-4">
          {merchantsLoading || merchantsError ? null : <AreaCard card={storesCard} kind="merchant" />}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="merchant-heading" className="text-base font-extrabold">
              {merchantsLoading ? t('Finding stores...') : countLabel(merchants.length === 1 ? t('1 store') : t('{0} stores', merchants.length), storeKms)}
            </h2>
            <div className="flex flex-wrap gap-2">
              <SavedChip on={savedOn('merchant')} onChange={(on) => setSavedTabs((tabs) => ({ ...tabs, merchant: on }))} />
              {storesQuery || !home ? <NearestChip on={nearest} onChange={setNearestOn} /> : null}
            </div>
          </div>
          {merchantsNotice && (
            <p role="status" aria-live="polite" className="rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
              {merchantsNotice}
            </p>
          )}
          {merchantsError && (
            <p role="alert" className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
              {merchantsError.message}
            </p>
          )}
          {merchantsLoading ? (
            <>
              <MerchantCardSkeleton />
              <MerchantCardSkeleton />
            </>
          ) : merchants.length === 0 && savedOn('merchant') ? (merchantsError ? null : <NothingSaved />
          ) : merchants.length === 0 ? (
            merchantsError || storesCard === 'empty' ? null : <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
              <Store className="size-8 text-muted-foreground" aria-hidden="true" />
              <p className="font-semibold">{t('No stores match yet')}</p>
              <p className="text-sm text-muted-foreground">{merchantKm != null ? nothingNear(merchantKm) : t('Try another category.')}</p>
            </div>
          ) : (
            <ul className="flex flex-col gap-3 pb-4">
              {merchants.map((merchant) => (
                <li key={merchant.id}><MerchantCard merchant={merchant} /></li>
              ))}
            </ul>
          )}
        </section>
      ) : id === 'properties' ? (
        <section aria-labelledby="properties-heading" className="flex flex-col gap-3 px-4 pt-4">
          {propertiesLoading || propertiesError ? null : <AreaCard card={staysCard} kind="properties" />}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="properties-heading" className="text-base font-extrabold">
              {propertiesLoading ? t('Finding stays...') : t('{0} place{1} to stay', visibleProperties.length, visibleProperties.length === 1 ? '' : 's')}
            </h2>
            <SavedChip on={savedOn('properties')} onChange={(on) => setSavedTabs((tabs) => ({ ...tabs, properties: on }))} />
          </div>
          {!propertiesLoading && visibleProperties.length > 0 && propertyFilters.checkIn && propertyFilters.checkOut ? (
            <p className="text-xs text-muted-foreground">{t('Rooms free for your dates')}</p>
          ) : null}
          <PropertyActiveFilters filters={propertyFilters} onChange={setPropertyFilters} />
          {propertiesNotice && (
            <p role="status" aria-live="polite" className="rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
              {propertiesNotice}
            </p>
          )}
          {propertiesError && (
            <p role="alert" className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
              {propertiesError.message}
            </p>
          )}
          {propertiesLoading ? (
            <>
              <PropertyCardSkeleton />
              <PropertyCardSkeleton />
            </>
          ) : visibleProperties.length === 0 && savedOn('properties') ? (propertiesError ? null : <NothingSaved />
          ) : visibleProperties.length === 0 ? (
            propertiesError || staysCard === 'empty' ? null : <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
              <BedDouble className="size-8 text-muted-foreground" aria-hidden="true" />
              <p className="font-semibold">{t('No places to stay match yet')}</p>
              <p className="text-sm text-muted-foreground">{t('Try another category, different dates or a higher price.')}</p>
              <Button variant="outline" size="sm" className="mt-2" onClick={() => setPropertyFilters(DEFAULT_PROPERTY_FILTERS)}>
                {t('Clear filters')}
              </Button>
            </div>
          ) : (
            <ul className="flex flex-col gap-4 pb-4">
              {visibleProperties.map((property) => (
                <li key={property.id}>
                  <PropertyCard property={property} dates={{ checkIn: propertyFilters.checkIn, checkOut: propertyFilters.checkOut }} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <section aria-labelledby="services-heading" className="flex flex-col gap-3 px-4 pt-4">
          {servicesLoading || servicesError ? null : <AreaCard card={servicesCard} kind="services" />}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="services-heading" className="text-base font-extrabold">
              {servicesLoading ? t('Finding providers...') : countLabel(providers.length === 1 ? t('1 service provider') : t('{0} service providers', providers.length), providerKms)}
            </h2>
            <div className="flex flex-wrap gap-2">
              <SavedChip on={savedOn('services')} onChange={(on) => setSavedTabs((tabs) => ({ ...tabs, services: on }))} />
              {servicesQuery || !home ? <NearestChip on={nearest} onChange={setNearestOn} /> : null}
            </div>
          </div>
          {servicesNotice && (
            <p role="status" aria-live="polite" className="rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
              {servicesNotice}
            </p>
          )}
          {servicesError && (
            <p role="alert" className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
              {servicesError.message}
            </p>
          )}
          {servicesLoading ? (
            <>
              <ServiceCardSkeleton />
              <ServiceCardSkeleton />
              <ServiceCardSkeleton />
            </>
          ) : providers.length === 0 && savedOn('services') ? (servicesError ? null : <NothingSaved />
          ) : providers.length === 0 ? (
            servicesError || servicesCard === 'empty' ? null : <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
              <Wrench className="size-8 text-muted-foreground" aria-hidden="true" />
              <p className="font-semibold">{t('No service providers match yet')}</p>
              <p className="text-sm text-muted-foreground">{serviceKm != null ? nothingNear(serviceKm) : t('Try another category.')}</p>
            </div>
          ) : (
            <ul className="flex flex-col gap-3 pb-4">
              {providers.map((provider) => (
                <li key={provider.id}><ServiceCard provider={provider} /></li>
              ))}
            </ul>
          )}
        </section>
      ))}
      </div>
      </div>
      ))}
      </div>
      </div>

      {detailGigster && (
        <GigsterDetailSheet
          gigster={detailGigster}
          startAt={detailServiceId}
          onClose={() => setDetailGigster(null)}
          onInvite={user ? (g) => {
            setDetailGigster(null)
            setInviteTargetGigster(g)
          } : undefined}
        />
      )}

      {inviteTargetGigster ? <InviteGigsterModal gigster={inviteTargetGigster} onClose={() => setInviteTargetGigster(null)} /> : null}

    </PullToRefresh>
    {/* Outside, so a drag in the form does not refresh the list. */}
    {pitchJob ? <PitchSheet key={pitchJob.id} job={pitchJob} open={pitchOpen} onOpenChange={setPitchOpen} /> : null}
    </>
  )
}
