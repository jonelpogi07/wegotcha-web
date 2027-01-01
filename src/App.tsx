import { t } from '@/lib/t'
import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate, RouterProvider, useSearchParams } from 'react-router'
import { AppShell, PageLoading } from '@/components/layout/app-shell'
import { AdminOnly, NonAdminOnly, RedirectIfAuthed, RequireAuth } from '@/components/require-auth'
import { ExplorePage } from '@/pages/explore-page'
import { MyGigsRedirect } from '@/pages/my-gigs-redirect'
import { InviteLink } from '@/components/invites'
import { CrashPage } from '@/pages/crash-page'
import { NotFound } from '@/pages/not-found-page'
import { usePreventZoom } from '@/hooks/use-prevent-zoom'

// Each page loads when it is first opened. Explore is where most people land, so it comes with the app.
const AdminPage = lazy(() => import('@/pages/admin-page').then((m) => ({ default: m.AdminPage })))
const ChatPage = lazy(() => import('@/pages/chat-page').then((m) => ({ default: m.ChatPage })))
const JobDetailsPage = lazy(() => import('@/pages/job-details-page').then((m) => ({ default: m.JobDetailsPage })))
const LoginPage = lazy(() => import('@/pages/login-page').then((m) => ({ default: m.LoginPage })))
const GigsterPage = lazy(() => import('@/pages/gigster-page').then((m) => ({ default: m.GigsterPage })))
const MerchantDetailPage = lazy(() => import('@/pages/merchant-detail-page').then((m) => ({ default: m.MerchantDetailPage })))
const MerchantDashboardPage = lazy(() => import('@/pages/merchant-dashboard-page').then((m) => ({ default: m.MerchantDashboardPage })))
const MessagesPage = lazy(() => import('@/pages/messages-page').then((m) => ({ default: m.MessagesPage })))
const NotificationsPage = lazy(() => import('@/pages/notifications-page').then((m) => ({ default: m.NotificationsPage })))
const EditJobPage = lazy(() => import('@/pages/edit-job-page').then((m) => ({ default: m.EditJobPage })))
const ProfilePage = lazy(() => import('@/pages/profile-page').then((m) => ({ default: m.ProfilePage })))
const ProfileSectionPage = lazy(() => import('@/pages/profile-section-page').then((m) => ({ default: m.ProfileSectionPage })))
const MerchantOrderPage = lazy(() => import('@/pages/merchant-order-page').then((m) => ({ default: m.MerchantOrderPage })))
const MerchantOrdersPage = lazy(() => import('@/pages/merchant-orders-page').then((m) => ({ default: m.MerchantOrdersPage })))
const TopUpPage = lazy(() => import('@/pages/top-up-page').then((m) => ({ default: m.TopUpPage })))
const ServiceDetailPage = lazy(() => import('@/pages/service-detail-page').then((m) => ({ default: m.ServiceDetailPage })))
const PropertyDetailPage = lazy(() => import('@/pages/property-detail-page').then((m) => ({ default: m.PropertyDetailPage })))
const PropertyDashboardPage = lazy(() => import('@/pages/property-dashboard-page').then((m) => ({ default: m.PropertyDashboardPage })))
const RiderDashboardPage = lazy(() => import('@/pages/rider-dashboard-page').then((m) => ({ default: m.RiderDashboardPage })))
const VerifyIdPage = lazy(() => import('@/pages/verify-id-page').then((m) => ({ default: m.VerifyIdPage })))
const VerifyPhonePage = lazy(() => import('@/pages/verify-phone-page').then((m) => ({ default: m.VerifyPhonePage })))
const ServiceDashboardPage = lazy(() => import('@/pages/service-dashboard-page').then((m) => ({ default: m.ServiceDashboardPage })))
const StaffPage = lazy(() => import('@/pages/staff-page').then((m) => ({ default: m.StaffPage })))
const WorkPage = lazy(() => import('@/pages/work-page').then((m) => ({ default: m.WorkPage })))
const TermsPage = lazy(() => import('@/pages/terms-page').then((m) => ({ default: m.TermsPage })))
const PrivacyPage = lazy(() => import('@/pages/privacy-page').then((m) => ({ default: m.PrivacyPage })))
const GuidelinesPage = lazy(() => import('@/pages/guidelines-page').then((m) => ({ default: m.GuidelinesPage })))
const RefundsPage = lazy(() => import('@/pages/refunds-page').then((m) => ({ default: m.RefundsPage })))
const AskPage = lazy(() => import('@/pages/ask-page').then((m) => ({ default: m.AskPage })))
const HelpPage = lazy(() => import('@/pages/help-page').then((m) => ({ default: m.HelpPage })))
const DeleteAccountPage = lazy(() => import('@/pages/delete-account-page').then((m) => ({ default: m.DeleteAccountPage })))

/** Rider alerts link here; a new delivery names its order, so the list can show it first. */
function RiderLink() {
  const order = /^\d+$/.exec(useSearchParams()[0].get('order') ?? '')?.[0]
  return <Navigate to={`/explore?tab=orders${order ? `&pill=available&order=${order}` : ''}`} replace />
}

const router = createBrowserRouter([{ errorElement: <CrashPage />, children: [
  {
    path: '/login',
    element: (
      <div className="min-h-dvh bg-background sm:py-6">
        <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-background sm:min-h-[calc(100dvh-3rem)] sm:rounded-[2rem] sm:border sm:border-border sm:shadow-xl">
          <RedirectIfAuthed to="/explore">
            <Suspense fallback={<PageLoading />}>
              <LoginPage />
            </Suspense>
          </RedirectIfAuthed>
        </div>
      </div>
    ),
  },
  {
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/explore" replace /> },
      { path: '/orders/:id', element: <RequireAuth title={t('Log in to see your order')}><MerchantOrderPage /></RequireAuth> },
      { path: '/rider', element: <RiderLink /> },
      { path: '/gigsters/:id', element: <NonAdminOnly><GigsterPage /></NonAdminOnly> },
      { path: '/merchants/:id', element: <NonAdminOnly><MerchantDetailPage /></NonAdminOnly> },
      { path: '/services/:id', element: <NonAdminOnly><ServiceDetailPage /></NonAdminOnly> },
      { path: '/properties/:id', element: <NonAdminOnly><PropertyDetailPage /></NonAdminOnly> },
      {
        path: '/merchant-orders',
        element: (
          <RequireAuth title={t('Log in to see your store orders')}>
            <NonAdminOnly>
              <MerchantOrdersPage />
            </NonAdminOnly>
          </RequireAuth>
        ),
      },
      {
        path: '/merchant-dashboard',
        element: (
          <RequireAuth title={t('Log in to manage your merchant profile')}>
            <NonAdminOnly>
              <MerchantDashboardPage />
            </NonAdminOnly>
          </RequireAuth>
        ),
      },
      {
        path: '/service-dashboard',
        element: (
          <RequireAuth title={t('Log in to manage your service profile')}>
            <NonAdminOnly>
              <ServiceDashboardPage />
            </NonAdminOnly>
          </RequireAuth>
        ),
      },
      {
        path: '/staff/:kind/:id',
        element: (
          <RequireAuth title={t('Log in to manage your staff')}>
            <NonAdminOnly>
              <StaffPage />
            </NonAdminOnly>
          </RequireAuth>
        ),
      },
      {
        path: '/work/:kind/:id',
        element: (
          <RequireAuth title={t('Log in to see your work')}>
            <NonAdminOnly>
              <WorkPage />
            </NonAdminOnly>
          </RequireAuth>
        ),
      },
      {
        path: '/rider-dashboard',
        element: (
          <RequireAuth title={t('Log in to become a Partner Rider')}>
            <NonAdminOnly>
              <RiderDashboardPage />
            </NonAdminOnly>
          </RequireAuth>
        ),
      },
      {
        path: '/verify-phone',
        element: (
          <RequireAuth title={t('Log in to verify your number')}>
            <NonAdminOnly>
              <VerifyPhonePage />
            </NonAdminOnly>
          </RequireAuth>
        ),
      },
      {
        path: '/verify-id',
        element: (
          <RequireAuth title={t('Log in to verify your ID')}>
            <NonAdminOnly>
              <VerifyIdPage />
            </NonAdminOnly>
          </RequireAuth>
        ),
      },
      {
        path: '/property-dashboard',
        element: (
          <RequireAuth title={t('Log in to manage your properties')}>
            <NonAdminOnly>
              <PropertyDashboardPage />
            </NonAdminOnly>
          </RequireAuth>
        ),
      },
      {
        path: '/explore',
        element: (
          <NonAdminOnly>
            <ExplorePage />
          </NonAdminOnly>
        ),
      },
      // Public legal pages: readable while logged out, so they are not wrapped in RequireAuth.
      { path: '/terms', element: <TermsPage /> },
      { path: '/privacy', element: <PrivacyPage /> },
      { path: '/guidelines', element: <GuidelinesPage /> },
      { path: '/refunds', element: <RefundsPage /> },
      { path: '/help', element: <HelpPage /> },
      { path: '/help/ask', element: <AskPage /> },
      { path: '/delete-account', element: <DeleteAccountPage /> },
      { path: '/jobs/:id', element: <JobDetailsPage /> },
      { path: '/jobs/:id/edit', element: <NonAdminOnly><EditJobPage /></NonAdminOnly> },
      { path: '/my-gigs', element: <MyGigsRedirect /> },
      { path: '/messages', element: <NonAdminOnly><MessagesPage /></NonAdminOnly> },
      { path: '/notifications', element: <NonAdminOnly><NotificationsPage /></NonAdminOnly> },
      { path: '/messages/:threadId', element: <NonAdminOnly><ChatPage /></NonAdminOnly> },
      { path: '/profile', element: <ProfilePage /> },
      { path: '/invite/:code', element: <InviteLink /> },
      { path: '/profile/:section', element: <ProfileSectionPage /> },
      { path: '/top-up', element: <RequireAuth title={t('Log in to top up')}><NonAdminOnly><TopUpPage /></NonAdminOnly></RequireAuth> },
      {
        path: '/admin',
        element: (
          <RequireAuth title={t('Admin access required')}>
            <AdminOnly>
              <AdminPage />
            </AdminOnly>
          </RequireAuth>
        ),
      },
      { path: '*', element: <NotFound /> },
    ],
  },
] }])

export function App() {
  usePreventZoom()

  return <RouterProvider router={router} />
}