import { t } from '@/lib/t'
import { RequireAuth } from '@/components/require-auth'
import { StaysTab } from '@/components/property/stays-tab'
import { AppliedGigs } from '@/components/explore/mine/applied-gigs'
import { DirectRequests } from '@/components/explore/mine/direct-requests'
import { MyOrders } from '@/components/explore/mine/my-orders'
import { PostedGigs } from '@/components/explore/mine/posted-gigs'
import { Empty, Loading } from '@/components/explore/mine/shared'
import { StoreOrders } from '@/components/explore/mine/store-orders'
import { useMyMerchant, useMyProperties, useMyRiderOrders, useMyServiceProvider } from '@/hooks/use-api'
import { useAuth } from '@/lib/auth'
import {
  isGigsterBookingIMade,
  isGigsterBookingOfMe,
  isPlainApplication,
  isPlainPostedGig,
  isServiceBookingIMade,
  type ExplorePill,
  type PillTab,
} from '@/lib/explore-pills'

type MinePill = Exclude<ExplorePill, 'all'>

export function ExploreMineView({ tab, pill }: { tab: PillTab; pill: MinePill }) {
  return (
    <RequireAuth title={t('Log in to see your activity')}>
      <MineContent tab={tab} pill={pill} />
    </RequireAuth>
  )
}

function MineContent({ tab, pill }: { tab: PillTab; pill: MinePill }) {
  const { user } = useAuth()
  const { data: provider } = useMyServiceProvider()
  if (!user) return null
  const myProviderId = provider?.id ?? null

  if (tab === 'gigs') {
    return pill === 'mine'
      ? <PostedGigs include={isPlainPostedGig} emptyTitle={t('No gigs posted yet')} emptyBody={t('Post what you need and choose from the people who apply.')} />
      : <AppliedGigs include={(a) => isPlainApplication(a, user.id, myProviderId)} emptyTitle={t('No pitches sent yet')} emptyBody={t('Find a gig nearby and send your first pitch.')} />
  }
  if (tab === 'gigsters') {
    return pill === 'mine'
      ? <PostedGigs include={isGigsterBookingIMade} emptyTitle={t('No gigster bookings yet')} emptyBody={t('Choose a person you like and book them.')} cta={t('See all gigsters')} to="/explore?tab=gigsters" />
      : <AppliedGigs include={(a) => isGigsterBookingOfMe(a, user.id)} emptyTitle={t('No bookings yet')} emptyBody={t('Clients who book you directly will show here.')} cta={t('Add what you can do')} to="/profile/work" />
  }
  if (tab === 'services') {
    if (pill === 'mine') {
      return <PostedGigs include={isServiceBookingIMade} emptyTitle={t('No service bookings yet')} emptyBody={t('Book a provider from the All providers list.')} cta={t('Explore services')} to="/explore?tab=services" />
    }
    return provider
      ? <DirectRequests providerId={provider.id} />
      : <Empty title={t('You don\'t offer a service yet')} body={t('Add your service so clients can book you.')} cta={t('Set up service')} to="/service-dashboard" />
  }
  if (tab === 'merchant') return pill === 'mine' ? <MyOrdersOrEmpty /> : <StoreSide />
  return pill === 'mine' ? <StaysTab side="guest" /> : <PropertySide />
}

function MyOrdersOrEmpty() {
  const { data, isLoading } = useMyRiderOrders()
  if (isLoading) return <Loading />
  if ((data?.delivery ?? []).length === 0) {
    return <Empty title={t('No orders yet')} body={t('Order from a store nearby.')} cta={t('Browse stores')} to="/explore?tab=merchant" />
  }
  return <div className="px-4 pt-4 pb-6"><MyOrders /></div>
}

function StoreSide() {
  const { data: merchant, isLoading } = useMyMerchant()
  if (isLoading) return <Loading />
  if (!merchant) return <Empty title={t('You don\'t have a store yet')} body={t('Open a store to take orders.')} cta={t('Set up store')} to="/merchant-dashboard" />
  return <div className="px-4 pt-4 pb-6"><StoreOrders /></div>
}

function PropertySide() {
  const { data: properties, isLoading } = useMyProperties()
  if (isLoading) return <Loading />
  if ((properties ?? []).length === 0) return <Empty title={t('You don\'t list a property yet')} body={t('List a place so guests can book it.')} cta={t('List a property')} to="/property-dashboard" />
  return <StaysTab side="owner" />
}
