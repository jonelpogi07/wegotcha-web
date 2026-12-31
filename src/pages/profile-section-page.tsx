import { t } from '@/lib/t'
import { PhotoStrip } from '@/components/photo-field'
import { SavedPinList } from '@/components/location/saved-pins'
import { isPublicFeedKey } from '@/lib/swr-cache'
import { language, setLanguage } from '@/lib/language'
import { useEffect, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router'
import {
  BedDouble,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  KeyRound,
  Mail,
  MessageCircle,
  MessageCircleMore,
  Pencil,
  Phone,
  RefreshCw,
  Send,
  ShieldAlert,
  Smartphone,
  Store,
  Truck,
  Wrench,
} from 'lucide-react'
import { toast } from 'sonner'
import { useSWRConfig } from 'swr'
import { SkillTag } from '@/components/badges'
import { BlockedUsersList } from '@/components/blocked-users-list'
import { ChangePasswordDialog } from '@/components/change-password-dialog'
import { DeleteAccountDialog } from '@/components/delete-account-dialog'
import { hasGoogleAnswer } from '@/lib/google'
import { EditProfileDialog } from '@/components/edit-profile-dialog'
import { useHideTutorialButtons } from '@/components/feature-tutorial-modal'
import { EarningsSection } from '@/components/earnings-section'
import { GigsterPreview, ShareMyCard } from '@/components/gigster/gigster-preview'
import { GigsterSetupCard } from '@/components/gigster/gigster-setup'
import { MyGigsterServices } from '@/components/gigster/my-gigster-services'
import { GcashAccountForm } from '@/components/gcash-account'
import { IdCheckNote } from '@/components/id-check-note'
import { PageHeader } from '@/components/layout/app-shell'
import { LegalLinks } from '@/components/legal/legal-page'
import { LocationPinPicker } from '@/components/location/location-pin-picker'
import { PinPlaceCard } from '@/components/location/pin-place'
import { RouteMap } from '@/components/location/route-map'
import { Stars } from '@/components/rating'
import { Invites } from '@/components/invites'
import { SavedList } from '@/components/saved-list'
import { RequireAuth } from '@/components/require-auth'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Button } from '@/components/ui/button'
import { AlertChoices } from '@/components/alert-choices'
import { ToggleSwitch } from '@/components/ui/toggle-switch'
import { UserAvatar } from '@/components/user-avatar'
import { Workplaces } from '@/components/staff/workplaces'
import { useAccent } from '@/context/AccentContext'
import { useMyMerchant, useMyPartnerRider, useMyServiceProvider, useUserReviews } from '@/hooks/use-api'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { ME_KEY, useAuth } from '@/lib/auth'
import { CATEGORY_LABELS, RATE_TYPE_VIEW_LABELS, timeAgo, WEEKDAYS } from '@/lib/format'
import { profileMenu, type ProfilePageId } from '@/lib/profile-menu'
import { hasPushSubscription, isPushSupported, lastPushError, resyncPushSubscription, setPushOptOut, subscribeToPush, unsubscribeFromPush } from '@/lib/push'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'
import { tokenStorage } from '@/services/token'
import type { Pin, UserDTO } from '@/types'
import { done } from '@/lib/done'

/** One page of the Profile menu, at /profile/:section. */
export function ProfileSectionPage() {
  const { section } = useParams()
  const [params] = useSearchParams()
  const { user } = useAuth()
  // Part of My gigster work, so the same people can open it.
  const preview = section === 'preview'
  const row = profileMenu({ admin: user?.role === 'ADMIN' }).find((r) => r.id === (preview ? 'work' : section))
  const title = preview ? t('See how clients see me') : row?.title ?? t('Profile')
  useDocumentTitle(title)

  // The page scroller stays mounted between pages, so a new page would open partway down.
  useEffect(() => {
    document.querySelector('main')?.scrollTo({ top: 0 })
  }, [section])

  return (
    <>
      <PageHeader title={title} backTo={params.get('kind') === 'DELIVERY' ? '/explore?tab=orders&pill=mine' : '/profile'} action={preview && user && row ? <ShareMyCard user={user} /> : undefined} />
      <RequireAuth title={section === 'invite' ? t('Sign up to use your code') : t('Log in to view your profile')}>
        {!user ? null : row ? (
          <div className="flex flex-col gap-4 px-4 pt-4 pb-6">
            {preview ? <GigsterPreview user={user} /> : <SectionBody id={row.id} user={user} />}
          </div>
        ) : (
          <Navigate to="/profile" replace />
        )}
      </RequireAuth>
    </>
  )
}

function SectionBody({ id, user }: { id: ProfilePageId; user: UserDTO }) {
  switch (id) {
    case 'businesses':
      return <Businesses />
    case 'saved':
      return <SavedList />
    case 'invite':
      return <Invites />
    case 'earnings':
      return <EarningsSection />
    case 'work':
      return <GigsterWork user={user} />
    case 'gcash':
      return <GcashAccountForm user={user} />
    case 'reviews':
      return <Reviews user={user} />
    case 'contact':
      return (
        <>
          <ContactCard user={user} />
          {user.role !== 'ADMIN' ? <HomeLocationSection /> : null}
          {user.role !== 'ADMIN' ? <SavedPinList /> : null}
        </>
      )
    case 'settings':
      return (
        <>
          <AppAppearanceSection />
          <AppPwaUtilitiesSection />
        </>
      )
    case 'account':
      return <Account user={user} />
  }
}

function Businesses() {
  const { data: merchant } = useMyMerchant()
  const { data: serviceProvider } = useMyServiceProvider()
  const { data: rider } = useMyPartnerRider()
  return (
    <>
      <IdCheckNote />
      <Workplaces />
      <div className="flex flex-col gap-3">
        <Link to="/merchant-dashboard" className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 transition-colors hover:bg-secondary">
          <Store className="size-5 text-[var(--accent-ink)]" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">{merchant ? t('Manage merchant storefront') : t('Become a merchant')}</span>
            <span className="block truncate text-xs text-muted-foreground">{merchant?.name ?? t('Set up a store and add products to the catalog.')}</span>
          </span>
        </Link>
        <Link to="/service-dashboard" className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 transition-colors hover:bg-secondary">
          <Wrench className="size-5 text-[var(--accent-ink)]" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">{serviceProvider ? t('Manage service profile') : t('Offer home services')}</span>
            <span className="block truncate text-xs text-muted-foreground">{serviceProvider?.name ?? t('Create a professional profile and service packages.')}</span>
          </span>
        </Link>
        <Link to="/property-dashboard" className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 transition-colors hover:bg-secondary">
          <BedDouble className="size-5 text-[var(--accent-ink)]" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">{t('List your property')}</span>
            <span className="block truncate text-xs text-muted-foreground">{t('Apartments, hotels and resorts guests can book.')}</span>
          </span>
        </Link>
        <Link to="/rider-dashboard" className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 transition-colors hover:bg-secondary">
          <Truck className="size-5 text-[var(--accent-ink)]" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">
              {rider ? t('Rider dashboard') : t('Become a Partner Rider')}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {rider ? t('Take store delivery orders near you.') : t('Earn from store delivery orders.')}
            </span>
          </span>
        </Link>
      </div>
    </>
  )
}

function GigsterWork({ user }: { user: UserDTO }) {
  const [editing, setEditing] = useState(false)
  return (
    <>
      <GigsterSetupCard />
      <Link to="/profile/preview" className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:bg-secondary">
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{t('See how clients see me')}</span>
          <span className="block text-xs text-muted-foreground">{t('Your card, photos and prices.')}</span>
        </span>
        <ChevronRight className="size-5 text-muted-foreground" aria-hidden="true" />
      </Link>
      <section aria-labelledby="skills-heading" className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
        <h2 id="skills-heading" className="text-sm font-bold">{t('Skills')}</h2>
        {user.skills.length ? (
          <div className="flex flex-wrap gap-2">
            {user.skills.map((s) => (
              <SkillTag key={s}>{CATEGORY_LABELS[s as keyof typeof CATEGORY_LABELS] ?? s}</SkillTag>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{t('Add a gigster service with a skill so posters know what you can do.')}</p>
        )}
      </section>
      <WorkPreferences user={user} onEdit={() => setEditing(true)} />
      <MyGigsterServices />
      {editing ? <EditProfileDialog user={user} open={editing} onOpenChange={setEditing} /> : null}
    </>
  )
}

function Account({ user }: { user: UserDTO }) {
  const [changingPassword, setChangingPassword] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(hasGoogleAnswer)
  const [downloading, setDownloading] = useState(false)

  async function onDownloadData() {
    setDownloading(true)
    try {
      const blob = await api.users.exportMyData()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'my-data.json'
      link.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      toast.error(t('Could not download your data'), {
        description: err instanceof Error ? err.message : t('Please try again.'),
      })
    } finally {
      setDownloading(false)
    }
  }

  return (
    <>
      <Button variant="outline" className="h-11 w-full justify-start" onClick={() => setChangingPassword(true)}>
        <KeyRound aria-hidden="true" />
        {user.hasPassword === false ? t('Set a password') : t('Change password')}
      </Button>
      {user.role !== 'ADMIN' ? (
        <>
          <Button variant="outline" className="h-11 w-full justify-start" onClick={onDownloadData} disabled={downloading}>
            <Download aria-hidden="true" />
            {t('Download my data')}
          </Button>
          <section aria-labelledby="blocked-heading" className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
            <h2 id="blocked-heading" className="text-sm font-bold">{t('Blocked users')}</h2>
            <BlockedUsersList />
          </section>
          <Button
            variant="destructive"
            className="h-11 w-full justify-start"
            onClick={() => setDeleteOpen(true)}
          >
            <ShieldAlert aria-hidden="true" />
            {t('Delete account')}
          </Button>
        </>
      ) : null}
      <LegalLinks className="self-center" />
      {changingPassword ? <ChangePasswordDialog onClose={() => setChangingPassword(false)} /> : null}
      <DeleteAccountDialog open={deleteOpen} onOpenChange={setDeleteOpen} />
    </>
  )
}

function ContactRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  const empty = !value || value === t('Not set')
  return (
    <li className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
        <p className={cn('truncate text-sm', empty ? 'italic text-muted-foreground' : 'font-medium text-foreground')}>
          {value}
        </p>
      </div>
    </li>
  )
}

function ContactCard({ user }: { user: UserDTO }) {
  const [editing, setEditing] = useState(false)
  const rows: { icon: React.ReactNode; label: string; value: string }[] = [
    { icon: <Mail className="size-4" aria-hidden="true" />, label: t('Email'), value: user.email ?? t('Not set') },
    { icon: <Phone className="size-4" aria-hidden="true" />, label: t('Phone'), value: user.phone ?? t('Not set') },
    {
      icon: <Smartphone className="size-4" aria-hidden="true" />,
      label: t('Viber'),
      value: user.viberNumber ?? t('Not set'),
    },
    {
      icon: <MessageCircleMore className="size-4" aria-hidden="true" />,
      label: t('WhatsApp'),
      value: user.whatsappNumber ?? t('Not set'),
    },
    {
      icon: <MessageCircle className="size-4" aria-hidden="true" />,
      label: t('Messenger'),
      value: user.messengerUsername ?? t('Not set'),
    },
    {
      icon: <Send className="size-4" aria-hidden="true" />,
      label: t('Telegram'),
      value: user.telegram ?? t('Not set'),
    },
  ]

  return (
    <section aria-labelledby="contact-heading" className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <h2 id="contact-heading" className="text-sm font-bold">
        {t('Contact details')}
      </h2>
      <ul className="flex flex-col divide-y divide-border">
        {rows.map((r) => (
          <ContactRow key={r.label} icon={r.icon} label={r.label} value={r.value} />
        ))}
      </ul>
      <Button variant="outline" className="h-11" onClick={() => setEditing(true)}>
        <Pencil aria-hidden="true" />
        {t('Edit profile')}
      </Button>
      {editing ? <EditProfileDialog user={user} open={editing} onOpenChange={setEditing} /> : null}
    </section>
  )
}

function WorkPreferences({ user, onEdit }: { user: UserDTO; onEdit: () => void }) {
  const safeDays = user.availableDays ?? []
  const anytime = safeDays.length === WEEKDAYS.length
  const selected = anytime ? [] : WEEKDAYS.filter((d) => safeDays.includes(d))

  const rateLabel = user.rateType ? RATE_TYPE_VIEW_LABELS[user.rateType] : t('Not specified')

  let negotiableLabel = t('Not specified')
  let negotiableClass = 'border-border bg-secondary text-muted-foreground'
  if (user.isNegotiable === true) {
    negotiableLabel = t('Negotiable')
    negotiableClass = 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)] dark:border-[var(--accent-border)] dark:bg-[var(--accent-soft)] dark:text-[var(--accent-ink)]'
  } else if (user.isNegotiable === false) {
    negotiableLabel = t('Fixed rate')
    negotiableClass = 'border-border bg-secondary text-foreground'
  }

  return (
    <section aria-labelledby="work-heading" className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <h2 id="work-heading" className="text-sm font-bold">
        {t('Work Preferences & Rates')}
      </h2>

      <div className="flex flex-col gap-1.5">
        <p className="text-[11px] font-medium text-muted-foreground">{t('Working Days')}</p>
        {safeDays.length === 0 ? (
          <p className="text-sm italic text-muted-foreground">{t('Not set')}</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {anytime ? (
              <span className="inline-flex items-center rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-ink)] dark:border-[var(--accent-border)] dark:bg-[var(--accent-soft)] dark:text-[var(--accent-ink)]">
                {t('Anytime')}
              </span>
            ) : (
              selected.map((day) => (
                <span
                  key={day}
                  className="inline-flex items-center rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-ink)]"
                >
                  {day}
                </span>
              ))
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-foreground">
          <Clock className="size-3.5" aria-hidden="true" />
          {rateLabel}
        </span>
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold',
            negotiableClass,
          )}
        >
          <RefreshCw className="size-3.5" aria-hidden="true" />
          {negotiableLabel}
        </span>
      </div>

      <Button variant="outline" className="h-11 w-full" onClick={onEdit}>
        <Pencil aria-hidden="true" />
        {t('Edit days and rates')}
      </Button>
    </section>
  )
}

function Reviews({ user }: { user: UserDTO }) {
  const { data, error, mutate } = useUserReviews(user.id)
  const reviews = data?.content ?? []

  return (
    <section aria-label={t('Reviews')} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      {user.ratingCount ? (
        <p className="flex items-center gap-1.5 text-sm font-bold">
          <Stars value={user.ratingAverage} size="size-3.5" />
          {user.ratingAverage.toFixed(1)}
        </p>
      ) : null}
      {!data ? (
        error ? (
          <div className="flex flex-col items-start gap-3">
            <p className="text-sm text-muted-foreground">{t('Could not load your reviews.')}</p>
            <Button variant="outline" className="h-11" onClick={() => void mutate()}>{t('Try again')}</Button>
          </div>
        ) : (
          <p role="status" className="text-sm text-muted-foreground">{t('Loading reviews…')}</p>
        )
      ) : reviews.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('No reviews yet. Complete a gig to earn your first one.')}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {reviews.map((r) => (
            <li key={r.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
              <UserAvatar user={r.reviewer} className="size-8 text-xs" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold">{r.reviewer.fullName}</p>
                  <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(r.createdAt)}</span>
                </div>
                <Stars value={r.rating} size="size-3" />
                {r.comment ? <p className="mt-1 text-sm text-foreground/80">{r.comment}</p> : null}
                <PhotoStrip photos={r.photos} label={t('Photo')} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function AccentColorSection({
  accent,
  setAccent,
  presets,
}: {
  accent: ReturnType<typeof useAccent>['accent']
  setAccent: ReturnType<typeof useAccent>['setAccent']
  presets: ReturnType<typeof useAccent>['presets']
}) {
  const selectedPreset = presets.find((p) => p.id === accent)
  const selectedLabel = selectedPreset?.label ?? ''

  return (
    <div className="flex flex-col gap-2">
      <h3 id="accent-heading" className="text-sm font-bold flex items-center gap-2">
        {t('Accent Color')}
        {selectedLabel && (
          <span className="text-sm font-normal text-muted-foreground" aria-hidden="true">
            · {selectedLabel}
          </span>
        )}
      </h3>
      <div
        className="grid grid-cols-6 gap-2"
        role="radiogroup"
        aria-labelledby="accent-heading"
      >
        {presets.map((p) => {
          const active = accent === p.id
          // Use dark ink for pastel swatches, white for orange
          const checkmarkColor = p.id === 'orange' ? '#ffffff' : '#0f172a'
          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={p.label}
              onClick={() => setAccent(p.id)}
              className={cn(
                'relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all',
                active
                  ? 'ring-2 ring-[var(--accent-primary)] ring-offset-2 ring-offset-background'
                  : 'hover:ring-2 hover:ring-[var(--accent-primary)]',
              )}
              style={{ backgroundColor: p.swatch }}
            >
              {active && (
                <span className="flex size-full items-center justify-center">
                  <Check className="size-5 drop-shadow-sm" aria-hidden="true" style={{ color: checkmarkColor }} />
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function AppPwaUtilitiesSection() {
  const [deferred, setDeferred] = useState<any>(
    typeof window !== 'undefined' ? (window as any).__deferredInstallPrompt : null,
  )
  const [installed, setInstalled] = useState<boolean>(
    typeof window !== 'undefined' &&
      (window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as any).standalone === true),
  )
  const [showModal, setShowModal] = useState(false)
  const [clearing, setClearing] = useState(false)

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? (window as any).__deferredInstallPrompt : null
    setDeferred(stored)
  }, [])

  async function install() {
    const prompt = deferred || (typeof window !== 'undefined' ? (window as any).__deferredInstallPrompt : null)
    if (!prompt) {
      setShowModal(true)
      return
    }
    prompt.prompt()
    const choice = await prompt.userChoice
    if (choice?.outcome === 'accepted') {
      setInstalled(true)
      setDeferred(null)
      if (typeof window !== 'undefined') {
        ;(window as any).__deferredInstallPrompt = null
      }
    }
  }

  async function clearCache() {
    setClearing(true)
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations()
        await Promise.all(regs.map((r) => r.unregister()))
      }
      if ('caches' in window) {
        const keys = await caches.keys()
        await Promise.all(keys.map((k) => caches.delete(k)))
      }
    } finally {
      window.location.reload()
    }
  }

  return (
    <section aria-labelledby="pwa-heading" className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <h2 id="pwa-heading" className="text-sm font-bold">{t('App')}</h2>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{t('Install App / Add to Home Screen')}</p>
          <p className="text-xs text-muted-foreground">{t('Install wegotcha for quick access')}</p>
        </div>
        {installed ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-muted-foreground">
            <CheckCircle2 className="size-3.5" aria-hidden="true" />
            {t('Installed')}
          </span>
        ) : (
          <Button variant="outline" size="sm" onClick={install}>
            <Download className="size-4" aria-hidden="true" />
            {t('Install')}
          </Button>
        )}
      </div>
      <div className="border-t border-border pt-3">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{t('Clear Cache & Refresh')}</p>
            <p className="text-xs text-muted-foreground">{t('Force-fetch the latest app version if screens look outdated')}</p>
          </div>
          <Button variant="outline" size="sm" onClick={clearCache} disabled={clearing}>
            <RefreshCw className={cn('size-4', clearing && 'animate-spin')} aria-hidden="true" />
            {t('Refresh')}
          </Button>
        </div>
      </div>
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowModal(false)}>
          <div className="rounded-2xl border border-border bg-card p-4 text-sm max-w-xs w-full" onClick={(e) => e.stopPropagation()}>
            <p className="flex items-center gap-2 font-semibold">
              <Download className="size-4" aria-hidden="true" />
              {t('Install wegotcha')}
            </p>
            <div className="mt-3 space-y-3 text-xs text-muted-foreground">
              <div>
                <p className="font-medium text-foreground mb-1">{t('Android / Chrome / Edge')}</p>
                <p>{t('Tap the browser menu (')}<kbd className="px-1.5 py-0.5 rounded bg-secondary border border-border font-mono text-[10px]">⋮</kbd>{t(') and select')}{' '}<strong>{t('Install app')}</strong>{' '}{t('or')}{' '}<strong>{t('Add to Home Screen')}</strong>.</p>
              </div>
              <div>
                <p className="font-medium text-foreground mb-1">{t('iPhone / iPad (Safari)')}</p>
                <p>{t('Tap the')}{' '}<strong>{t('Share')}</strong>{' '}{t('icon')}{' '}<span className="inline-flex items-center justify-center size-5 rounded bg-secondary border border-border">⬆</span>{' '}{t('and select')}{' '}<strong>{t('Add to Home Screen')}</strong>.</p>
              </div>
            </div>
            <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => setShowModal(false)}>
              {t('Got it')}
            </Button>
          </div>
        </div>
      )}
    </section>
  )
}
const LANGUAGES = [['en', 'English'], ['tl', 'Tagalog']] as const

/** Off = nobody sees when you are active. Saved on the account, so it counts on every device. */
function ShowActiveSetting() {
  const { user } = useAuth()
  const { mutate } = useSWRConfig()
  const [saving, setSaving] = useState(false)
  if (!user || user.role === 'ADMIN') return null

  async function save(showActive: boolean) {
    setSaving(true)
    try {
      await api.users.updateMe({ showActive })
      await mutate([ME_KEY, tokenStorage.get()])
    } catch {
      toast.error(t('Could not save. Please try again.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex items-center justify-between gap-4 border-t border-border pt-3">
      <div className="min-w-0 flex-1">
        <p id="show-active-label" className="text-sm font-medium">{t('Show when you are active')}</p>
        <p className="text-xs text-muted-foreground">{t('Others see a green dot, or when you were last active')}</p>
      </div>
      <ToggleSwitch checked={user.showActive !== false} disabled={saving} onChange={(on) => void save(on)} aria-labelledby="show-active-label" />
    </div>
  )
}

function AppAppearanceSection() {
  const { accent, setAccent, presets } = useAccent()
  const [hideTutorialButtons, setHideTutorialButtons] = useHideTutorialButtons()

  return (
    <section aria-label={t('Look and alerts')} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{t('Theme')}</p>
              <p className="text-xs text-muted-foreground">{t('Choose light or dark')}</p>
            </div>
            <ThemeToggle />
          </div>
        <div className="flex items-center justify-between gap-4 border-t border-border pt-3">
          <div className="min-w-0 flex-1">
            <p id="language-label" className="text-sm font-medium">Language / Wika</p>
            <p className="text-xs text-muted-foreground">{t('Choose the language of the screens')}</p>
          </div>
          <div role="radiogroup" aria-labelledby="language-label" className="flex rounded-full bg-secondary p-1">
            {LANGUAGES.map(([id, label]) => (
              <button key={id} type="button" role="radio" aria-checked={language() === id} onClick={() => language() !== id && setLanguage(id)}
                className={`min-h-9 rounded-full px-3 text-sm font-semibold ${language() === id ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-border pt-3">
          <div className="min-w-0 flex-1">
            <p id="hide-tutorial-buttons-label" className="text-sm font-medium">{t('Hide tutorial buttons')}</p>
            <p className="text-xs text-muted-foreground">{t('Hide ? and “How it works” help buttons')}</p>
          </div>
          <ToggleSwitch
            checked={hideTutorialButtons}
            onChange={setHideTutorialButtons}
            aria-labelledby="hide-tutorial-buttons-label"
          />
        </div>
        <ShowActiveSetting />
        <div className="border-t border-border pt-3">
          <AccentColorSection accent={accent} setAccent={setAccent} presets={presets} />
        </div>
        <div className="border-t border-border pt-3">
          <PushNotificationSetting />
        </div>
        <AlertChoices />
      </div>
    </section>
  )
}
/** Phone (web push) notifications for this device: on subscribes, off removes this device's subscription. */
function PushNotificationSetting() {
  const { user } = useAuth()
  const supported = isPushSupported()
  const [on, setOn] = useState(false)
  const [busy, setBusy] = useState(supported)
  const [note, setNote] = useState('')

  useEffect(() => {
    if (!supported) return
    let active = true
    // Recreate a subscription a sign-out dropped (unless turned off here) before reading the state.
    void resyncPushSubscription().then(hasPushSubscription).then((subscribed) => {
      if (!active) return
      setOn(subscribed)
      setBusy(false)
    })
    return () => {
      active = false
    }
  }, [supported])

  async function toggle(next: boolean) {
    setBusy(true)
    setNote('')
    if (next) {
      const result = await subscribeToPush()
      setOn(result === 'subscribed')
      if (result === 'denied') setNote(t('Notifications are blocked. Allow them in your browser or phone settings.'))
      else if (result === 'unavailable') setNote(t('Couldn\'t turn them on. {0}', lastPushError))
    } else {
      setPushOptOut(true)
      await unsubscribeFromPush()
      setOn(false)
    }
    setBusy(false)
  }

  const description = !supported
    ? t('Not available in this browser. On iPhone, add wegotcha to your Home Screen and open it from there.')
    : user?.role === 'ADMIN'
      ? t('Alerts for new requests that wait for an admin, even when the app is closed. Applies to this device.')
      : t('Alerts for applications, offers, orders and messages, even when the app is closed. Applies to this device.')

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p id="push-notifications-label" className="text-sm font-medium">{t('Phone notifications')}</p>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
        <ToggleSwitch
          checked={on}
          onChange={(next) => void toggle(next)}
          disabled={!supported || busy}
          aria-labelledby="push-notifications-label"
        />
      </div>
      <p role="status" className="text-xs font-medium empty:hidden">{note}</p>
    </div>
  )
}

function HomeLocationSection() {
  const { user } = useAuth()
  const { mutate } = useSWRConfig()
  const [pin, setPin] = useState<Pin | null>(() =>
    user?.homeLat != null && user?.homeLng != null ? { lat: user.homeLat, lng: user.homeLng } : null,
  )
  const [saving, setSaving] = useState(false)
  // Locked until "Edit": scrolling the Profile page kept dragging the pin map.
  const [editing, setEditing] = useState(false)
  const storedPin: Pin | null = user?.homeLat != null && user?.homeLng != null ? { lat: user.homeLat, lng: user.homeLng } : null
  // The pin matches what is stored: show it as saved so the tap visibly did something.
  const saved = !!pin && user?.homeLat != null && user?.homeLng != null && Math.abs(user.homeLat - pin.lat) < 1e-6 && Math.abs(user.homeLng - pin.lng) < 1e-6

  async function save() {
    if (!pin) return
    setSaving(true)
    try {
      await api.users.updateMyLocation({ lat: pin.lat, lng: pin.lng })
      await done(t('Home location saved'))
      await mutate([ME_KEY, tokenStorage.get()])
      void mutate(isPublicFeedKey) // distances are measured from the home pin
      setEditing(false)
    } catch (error) {
      toast.error(t('Could not save your home location'), {
        description: error instanceof Error ? error.message : t('Please try again.'),
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <section aria-labelledby="home-location-heading" className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <h2 id="home-location-heading" className="text-sm font-bold">{t('Home location')}</h2>
      <p className="text-xs text-muted-foreground">
        {t('Your home location for deliveries. It fills the venue by default. Only you can see it.')}
      </p>
      {editing ? (
        <>
          <LocationPinPicker value={pin} onChange={setPin} height={180} />
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" disabled={saving} onClick={() => { setPin(storedPin); setEditing(false) }}>
              {t('Cancel')}
            </Button>
            <Button type="button" disabled={!pin || saving || saved} onClick={() => void save()}>
              {saving ? t('Saving…') : t('Save')}
            </Button>
          </div>
        </>
      ) : (
        <>
          {storedPin ? (
            <>
              <RouteMap pickup={storedPin} height={160} />
              <PinPlaceCard value={storedPin} />
            </>
          ) : (
            <p className="rounded-xl bg-secondary px-3 py-2 text-xs text-muted-foreground">{t('No home location set yet.')}</p>
          )}
          <Button type="button" variant="outline" onClick={() => setEditing(true)}>
            <Pencil aria-hidden="true" />
            {storedPin ? t('Edit home location') : t('Set home location')}
          </Button>
        </>
      )}
    </section>
  )
}