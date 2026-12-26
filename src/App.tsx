import { t } from '@/lib/t'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'
import { AppShell } from '@/components/layout/app-shell'
import { AdminOnly, NonAdminOnly, RedirectIfAuthed, RequireAuth } from '@/components/require-auth'
import { AdminPage } from '@/pages/admin-page'
import { ChatPage } from '@/pages/chat-page'
import { ExplorePage } from '@/pages/explore-page'
import { JobDetailsPage } from '@/pages/job-details-page'
import { LoginPage } from '@/pages/login-page'
import { MerchantDetailPage } from '@/pages/merchant-detail-page'
import { MerchantDashboardPage } from '@/pages/merchant-dashboard-page'
import { MessagesPage } from '@/pages/messages-page'
import { NotificationsPage } from '@/pages/notifications-page'
import { MyGigsRedirect } from '@/pages/my-gigs-redirect'
import { EditJobPage } from '@/pages/edit-job-page'
import { InviteLink } from '@/components/invites'
import { ProfilePage } from '@/pages/profile-page'
import { ProfileSectionPage } from '@/pages/profile-section-page'
import { MerchantOrderPage } from '@/pages/merchant-order-page'
import { MerchantOrdersPage } from '@/pages/merchant-orders-page'
import { TopUpPage } from '@/pages/top-up-page'
import { ServiceDetailPage } from '@/pages/service-detail-page'
import { PropertyDetailPage } from '@/pages/property-detail-page'
import { PropertyDashboardPage } from '@/pages/property-dashboard-page'
import { RiderDashboardPage } from '@/pages/rider-dashboard-page'
import { VerifyIdPage } from '@/pages/verify-id-page'
import { VerifyPhonePage } from '@/pages/verify-phone-page'
import { ServiceDashboardPage } from '@/pages/service-dashboard-page'
import { CrashPage } from '@/pages/crash-page'
import { NotFound } from '@/pages/not-found-page'
import { StaffPage } from '@/pages/staff-page'
import { WorkPage } from '@/pages/work-page'
import { TermsPage } from '@/pages/terms-page'
import { PrivacyPage } from '@/pages/privacy-page'
import { GuidelinesPage } from '@/pages/guidelines-page'
import { RefundsPage } from '@/pages/refunds-page'
import { AskPage } from '@/pages/ask-page'
import { HelpPage } from '@/pages/help-page'
import { DeleteAccountPage } from '@/pages/delete-account-page'
import { usePreventZoom } from '@/hooks/use-prevent-zoom'

const router = createBrowserRouter([{ errorElement: <CrashPage />, children: [
  {
    path: '/login',
    element: (
      <div className="min-h-dvh bg-background sm:py-6">
        <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-background sm:min-h-[calc(100dvh-3rem)] sm:rounded-[2rem] sm:border sm:border-border sm:shadow-xl">
          <RedirectIfAuthed to="/explore">
            <LoginPage />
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
      { path: '/rider', element: <Navigate to="/explore?tab=orders" replace /> },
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