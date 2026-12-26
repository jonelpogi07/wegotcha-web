import useSWR from 'swr'
import { useAuth } from '@/lib/auth'
import { api } from '@/services/api'
import type {
  AdminApplicationSearchParams,
  AdminCatalogPartnerSearchParams,
  AdminGigSearchParams,
  AdminReportSearchParams,
  AdminOrderSearchParams,
  AdminProductSearchParams,
  AdminStaySearchParams,
  AdminUserSearchParams,
  IdCheckStatus,
  PartnerRiderStatus,
} from '@/types'

/** Background polling cadence for admin views (slower while the tab is hidden). */
const ADMIN_REFRESH_INTERVAL = 10_000
// Never 0 while hidden: SWR would end the polling for good. It skips the request itself.
const adminRefreshInterval = () => ADMIN_REFRESH_INTERVAL

/** Admin data is only fetched for authenticated ADMIN users; everyone else gets a null key. */
function useAdminEnabled() {
  const { isAuthenticated, user } = useAuth()
  return isAuthenticated && user?.role === 'ADMIN'
}

/** Counting everything is heavy, so only To do keeps asking. Elsewhere it loads once, on focus and after an action. */
export function useAdminOverview(live: boolean) {
  const enabled = useAdminEnabled()
  return useSWR(enabled ? '/admin/overview' : null, () => api.admin.overview(), {
    refreshInterval: live ? adminRefreshInterval : 0,
    revalidateOnFocus: true,
  })
}

export function useAdminApplications(params: AdminApplicationSearchParams) {
  const enabled = useAdminEnabled()
  const key = enabled ? ['/admin/applications', params] : null
  return useSWR(key, () => api.admin.applications(params), {
    keepPreviousData: true,
    refreshInterval: adminRefreshInterval,
    revalidateOnFocus: true,
  })
}

export function useAdminGigs(params: AdminGigSearchParams) {
  const enabled = useAdminEnabled()
  const key = enabled ? ['/admin/gigs', params] : null
  return useSWR(key, () => api.admin.gigs(params), {
    keepPreviousData: true,
    refreshInterval: adminRefreshInterval,
    revalidateOnFocus: true,
  })
}

export function useAdminGigDetail(id: number | null) {
  const enabled = useAdminEnabled()
  const key = enabled && id !== null ? `/admin/gigs/${id}` : null
  return useSWR(
    key,
    () => {
      if (id === null) throw new Error('Cannot fetch gig details without a gig ID')
      return api.admin.gig(id)
    },
    { revalidateOnFocus: true },
  )
}

export function useAdminUsers(params: AdminUserSearchParams) {
  const enabled = useAdminEnabled()
  const key = enabled ? ['/admin/users', params] : null
  return useSWR(key, () => api.admin.users(params), {
    keepPreviousData: true,
    refreshInterval: adminRefreshInterval,
    revalidateOnFocus: true,
  })
}

export function useAdminUserGigsterServices(userId: number | null) {
  const enabled = useAdminEnabled()
  const key = enabled && userId !== null ? `/admin/users/${userId}/gigster-services` : null
  return useSWR(key, () => api.admin.userGigsterServices(userId!), {
    refreshInterval: adminRefreshInterval,
    revalidateOnFocus: true,
  })
}

export function useAdminProperties(params: AdminCatalogPartnerSearchParams) {
  const enabled = useAdminEnabled()
  const key = enabled ? ['/admin/properties', params] : null
  return useSWR(key, () => api.admin.properties(params), {
    keepPreviousData: true,
    refreshInterval: adminRefreshInterval,
    revalidateOnFocus: true,
  })
}

export function useAdminStays(params: AdminStaySearchParams) {
  const enabled = useAdminEnabled()
  const key = enabled ? ['/admin/stays', params] : null
  return useSWR(key, () => api.admin.stays(params), {
    keepPreviousData: true,
    refreshInterval: adminRefreshInterval,
    revalidateOnFocus: true,
  })
}

type CatalogKind = 'merchants' | 'service-providers' | 'properties'

export function useAdminCatalogPartners(
  kind: CatalogKind,
  params: AdminCatalogPartnerSearchParams,
) {
  const enabled = useAdminEnabled()
  const key = enabled ? [`/admin/${kind}`, params] : null
  return useSWR(key, () => kind === 'merchants'
    ? api.admin.merchants(params)
    : kind === 'properties'
      ? api.admin.properties(params)
      : api.admin.serviceProviders(params), {
    keepPreviousData: true,
    refreshInterval: adminRefreshInterval,
    revalidateOnFocus: true,
  })
}

export function useAdminCatalogPartner(
  kind: CatalogKind,
  id: number | null,
) {
  const enabled = useAdminEnabled()
  const key = enabled && id !== null ? `/admin/${kind}/${id}` : null
  return useSWR(
    key,
    () => {
      if (id === null) throw new Error('Cannot fetch catalog partner details without an ID')
      if (kind === 'merchants') return api.admin.merchant(id)
      if (kind === 'properties') return api.admin.property(id)
      return api.admin.serviceProvider(id)
    },
    { revalidateOnFocus: true },
  )
}

export function useAdminReports(params: AdminReportSearchParams) {
  const enabled = useAdminEnabled()
  const key = enabled ? ['/admin/reports', params] : null
  return useSWR(key, () => api.admin.reports(params), {
    keepPreviousData: true,
    refreshInterval: adminRefreshInterval,
    revalidateOnFocus: true,
  })
}
export function usePromoCodes(page: number) {
  const enabled = useAdminEnabled()
  return useSWR(enabled ? ['/admin/promo-codes', page] : null, () => api.admin.promoCodes(page), { keepPreviousData: true })
}

export function useCrashReports(page: number) {
  const enabled = useAdminEnabled()
  return useSWR(enabled ? ['/admin/crash-reports', page] : null, () => api.admin.crashReports(page), {
    refreshInterval: adminRefreshInterval,
    revalidateOnFocus: true,
    keepPreviousData: true,
  })
}

export function useHelpRequests(page: number) {
  const enabled = useAdminEnabled()
  return useSWR(enabled ? ['/admin/help-requests', page] : null, () => api.admin.helpRequests(page), {
    refreshInterval: adminRefreshInterval,
    revalidateOnFocus: true,
    keepPreviousData: true,
  })
}

export function usePhoneChecks() {
  const enabled = useAdminEnabled()
  return useSWR(enabled ? '/admin/phone-checks' : null, () => api.admin.phoneChecks(), {
    refreshInterval: adminRefreshInterval,
    revalidateOnFocus: true,
  })
}

export function useIdChecks(status: IdCheckStatus, page = 0) {
  const enabled = useAdminEnabled()
  return useSWR(enabled ? ['/admin/id-checks', status, page] : null, () => api.admin.idChecks(status, page), {
    refreshInterval: adminRefreshInterval,
    revalidateOnFocus: true,
  })
}

export function usePartnerRiders(status?: PartnerRiderStatus, page = 0) {
  const enabled = useAdminEnabled()
  return useSWR(enabled ? ['/admin/partner-riders', status ?? 'ALL', page] : null, () => api.admin.partnerRiders(status, page), {
    keepPreviousData: true,
    refreshInterval: adminRefreshInterval,
    revalidateOnFocus: true,
  })
}

export function useFlaggedRiderOrders() {
  const enabled = useAdminEnabled()
  return useSWR(enabled ? '/admin/rider-orders/flagged' : null, () => api.admin.flaggedRiderOrders(), {
    refreshInterval: adminRefreshInterval,
    revalidateOnFocus: true,
  })
}

/** Online orders where the store has not handed the rider the delivery fee. */
export function useUnpaidRiderFees() {
  const enabled = useAdminEnabled()
  return useSWR(enabled ? '/admin/rider-orders/unpaid-fees' : null, () => api.admin.unpaidRiderFees(), {
    refreshInterval: adminRefreshInterval,
    revalidateOnFocus: true,
  })
}

export function useAdminOrders(params: AdminOrderSearchParams) {
  const enabled = useAdminEnabled()
  return useSWR(enabled ? ['/admin/orders', params] : null, () => api.admin.orders(params), {
    keepPreviousData: true,
    refreshInterval: adminRefreshInterval,
    revalidateOnFocus: true,
  })
}

export function useAdminProducts(params: AdminProductSearchParams) {
  const enabled = useAdminEnabled()
  return useSWR(enabled ? ['/admin/products', params] : null, () => api.admin.products(params), {
    keepPreviousData: true,
    refreshInterval: adminRefreshInterval,
    revalidateOnFocus: true,
  })
}

export function useAdminProductCounts() {
  const enabled = useAdminEnabled()
  return useSWR(enabled ? '/admin/products/counts' : null, () => api.admin.productCounts(), {
    keepPreviousData: true,
    refreshInterval: adminRefreshInterval,
    revalidateOnFocus: true,
  })
}

/** Loads once: these are heavy counts, so there is a Refresh button instead of polling. Null loads nothing. */
export function useAdminNumbers(range: { from?: string; to?: string } | null) {
  const enabled = useAdminEnabled()
  return useSWR(enabled && range ? ['/admin/numbers', range.from, range.to] : null, () => api.admin.numbers(range!), {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
  })
}
