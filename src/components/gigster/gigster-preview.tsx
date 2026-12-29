import { t } from '@/lib/t'
import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { BrandLoader } from '@/components/brand-loader'
import { EditProfileDialog } from '@/components/edit-profile-dialog'
import { GigsterCard } from '@/components/gigster/gigster-card'
import { GigsterDetailSheet } from '@/components/gigster/gigster-detail-sheet'
import { GigsterSetupCard } from '@/components/gigster/gigster-setup'
import { Button, buttonVariants } from '@/components/ui/button'
import { ShareButton } from '@/components/listing-actions'
import { useMyGigsterServices, useMyMerchant, useMyServiceProvider } from '@/hooks/use-api'
import { gigsterPreview, listedAsGigster } from '@/lib/gigster-preview'
import { cn } from '@/lib/utils'
import type { UserDTO } from '@/types'

const nothing = () => {}

function BusinessLink({ to, title, name }: { to: string; title: string; name: string }) {
  return (
    <Link to={to} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 transition-colors hover:bg-secondary">
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block truncate text-xs text-muted-foreground">{name}</span>
      </span>
      <ChevronRight className="size-5 text-muted-foreground" aria-hidden="true" />
    </Link>
  )
}

/** Share in the page header. Only for people whose link opens: business owners share their store or service page. */
export function ShareMyCard({ user }: { user: UserDTO }) {
  const { data: merchant } = useMyMerchant()
  const { data: provider } = useMyServiceProvider()
  return listedAsGigster({ merchant, provider }) ? <ShareButton path={`/gigsters/${user.id}`} name={user.fullName} /> : null
}

/** My own card and profile, as clients see them in Gigsters. */
export function GigsterPreview({ user }: { user: UserDTO }) {
  const services = useMyGigsterServices()
  const store = useMyMerchant()
  const business = useMyServiceProvider()
  const merchant = store.data
  const provider = business.data
  const listed = listedAsGigster({ merchant, provider })
  const retry = () => { for (const request of [services, store, business]) if (request.error) void request.mutate() }
  const [open, setOpen] = useState<{ serviceId?: number } | null>(null)
  const [editing, setEditing] = useState(false)

  if (listed === false) {
    return (
      <>
        <p className="text-sm text-muted-foreground">{t('Clients find you through your business, so you are not in the Gigsters list.')}</p>
        {merchant ? <BusinessLink to={`/merchants/${merchant.id}`} title={t('View store')} name={merchant.name} /> : null}
        {provider ? <BusinessLink to={`/services/${provider.id}`} title={t('View profile')} name={provider.name} /> : null}
      </>
    )
  }
  if (!services.data || !listed) {
    if (!services.error && !store.error && !business.error) return <BrandLoader />
    return (
      <>
        <p className="text-sm text-muted-foreground">{t('Could not load this page.')}</p>
        <Button variant="outline" className="h-11" onClick={retry}>{t('Try again')}</Button>
      </>
    )
  }
  const me = gigsterPreview(user, services.data)
  return (
    <>
      <p className="text-sm text-muted-foreground">{t('This is how clients see you in Gigsters. Tap your card to see your full profile.')}</p>
      <GigsterCard preview gigster={me} onOpen={(serviceId) => setOpen({ serviceId })} onInvite={nothing} />
      <GigsterSetupCard />
      <Link to="/profile/work" className={cn(buttonVariants({ variant: 'outline' }), 'h-11')}>{t('Edit my services and photos')}</Link>
      <Button variant="outline" className="h-11" onClick={() => setEditing(true)}>{t('Edit profile')}</Button>
      {open ? <GigsterDetailSheet preview gigster={me} startAt={open.serviceId} onClose={() => setOpen(null)} onInvite={nothing} /> : null}
      {editing ? <EditProfileDialog user={user} open={editing} onOpenChange={setEditing} /> : null}
    </>
  )
}
