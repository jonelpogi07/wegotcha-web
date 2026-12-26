import { useEffect, useState } from 'react'
import { Settings, UserRound } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router'
import { AdminApplicationsTab } from '@/components/admin/AdminApplicationsTab'
import { AdminCatalogPartnersTab } from '@/components/admin/AdminCatalogPartnersTab'
import { AdminDisputesTab } from '@/components/admin/AdminDisputesTab'
import { AdminGigsTab, type AdminGigsFilterState } from '@/components/admin/AdminGigsTab'
import { AdminPromosTab } from '@/components/admin/AdminPromosTab'
import { AdminCrashesTab } from '@/components/admin/AdminCrashesTab'
import { AdminHelpTab } from '@/components/admin/AdminHelpTab'
import { AdminIdChecksTab } from '@/components/admin/AdminIdChecksTab'
import { AdminNav } from '@/components/admin/AdminNav'
import { AdminNumbersTab } from '@/components/admin/AdminNumbersTab'
import { AdminOrdersTab } from '@/components/admin/AdminOrdersTab'
import { AdminPartnerRidersTab } from '@/components/admin/AdminPartnerRidersTab'
import { AdminPhonesTab } from '@/components/admin/AdminPhonesTab'
import { AdminProductsTab } from '@/components/admin/AdminProductsTab'
import { AdminReportsTab } from '@/components/admin/AdminReportsTab'
import { AdminSettingsTab } from '@/components/admin/AdminSettingsTab'
import { AdminStaysTab } from '@/components/admin/AdminStaysTab'
import { AdminTodoTab } from '@/components/admin/AdminTodoTab'
import { AdminTopUpsTab } from '@/components/admin/AdminTopUpsTab'
import { AdminUsersTab, type AdminUsersFilterState } from '@/components/admin/AdminUsersTab'
import { Choices } from '@/components/admin/admin-shared'
import { PageHeader } from '@/components/layout/app-shell'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { adminHref, readAdminUrl, sectionOf, type AdminTab } from '@/lib/admin-nav'
import type { ApplicationStatus, ReportStatus } from '@/types'

const REPORT_STATUSES: ReportStatus[] = ['PENDING', 'APPEALED', 'REFUNDED', 'RESOLVED', 'REJECTED']
const PROBLEMS: { value: AdminTab; label: string }[] = [{ value: 'disputes', label: 'Disputes' }, { value: 'reports', label: 'Complaints' }]
const HEADER_LINK = 'flex size-11 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring md:hidden'

export function AdminPage() {
  // The address is the only memory of where the admin is, so refresh, Back and alert links all work.
  const { search } = useLocation()
  const navigate = useNavigate()
  const { tab, show } = readAdminUrl(search)
  const open = (next: AdminTab, nextShow?: string) => void navigate(adminHref(next, nextShow))
  const narrow = (nextShow?: string) => void navigate(adminHref(tab, nextShow), { replace: true })

  const [usersFilters, setUsersFilters] = useState<AdminUsersFilterState>({ role: 'ALL', status: 'ALL', activity: 'ALL', gigCoinFilter: 'ALL' })
  const [gigsFilters, setGigsFilters] = useState<AdminGigsFilterState>({ q: '', status: 'ALL', barangay: '', city: '', schedule: 'ALL' })
  const [applicationsStatus, setApplicationsStatus] = useState<'ALL' | ApplicationStatus>('ALL')

  const section = sectionOf(tab)
  const list = section?.tabs.find((item) => item.id === tab)
  const problems = tab === 'disputes' || tab === 'reports'
  const title = tab === 'settings' ? 'Settings' : problems ? 'Problems' : list?.queue ? list.label : section?.label ?? 'Admin'
  const choices = problems
    ? PROBLEMS
    : list?.queue || !section || section.tabs.length === 1 ? [] : section.tabs.filter((item) => !item.queue).map((item) => ({ value: item.id, label: item.label }))
  useDocumentTitle(`${title} · Admin`)

  useEffect(() => {
    document.querySelector('main')?.scrollTo(0, 0)
  }, [tab])

  function screen() {
    switch (tab) {
      case 'todo': return <AdminTodoTab onOpen={open} />
      case 'disputes': {
        const status = REPORT_STATUSES.find((item) => item === show) ?? 'ALL'
        return <AdminDisputesTab status={status} onStatusChange={(next) => narrow(next === 'ALL' ? undefined : next)} />
      }
      case 'reports': return <AdminReportsTab />
      case 'ids': return <AdminIdChecksTab />
      case 'phones': return <AdminPhonesTab />
      case 'topups': return <AdminTopUpsTab key={show} waitingOnly={show === 'waiting'} />
      case 'help': return <AdminHelpTab />
      case 'promos': return <AdminPromosTab />
      case 'crashes': return <AdminCrashesTab />
      case 'numbers': return <AdminNumbersTab onOpenSettings={() => open('settings')} />
      case 'gigs': return <AdminGigsTab filters={gigsFilters} onFiltersChange={setGigsFilters} />
      case 'applications': return <AdminApplicationsTab status={applicationsStatus} onStatusChange={setApplicationsStatus} />
      case 'orders': return <AdminOrdersTab needsChecking={show === 'check'} onNeedsCheckingChange={(check) => narrow(check ? 'check' : undefined)} />
      case 'stays': return <AdminStaysTab />
      case 'users': return <AdminUsersTab filters={usersFilters} onFiltersChange={setUsersFilters} />
      case 'riders': return <AdminPartnerRidersTab />
      case 'merchants': return <AdminCatalogPartnersTab key={`${tab}-${show}`} kind="merchants" waitingOnly={show === 'waiting'} />
      case 'products': return <AdminProductsTab />
      case 'services': return <AdminCatalogPartnersTab key={`${tab}-${show}`} kind="service-providers" waitingOnly={show === 'waiting'} />
      case 'properties': return <AdminCatalogPartnersTab key={`${tab}-${show}`} kind="properties" waitingOnly={show === 'waiting'} />
      case 'settings': return <AdminSettingsTab />
    }
  }

  return (
    <div className="admin-page flex min-h-full shrink-0 grow flex-col md:flex-row">
      <AdminNav tab={tab} />
      <div className="flex min-w-0 flex-1 flex-col">
        <PageHeader
          title={title}
          backTo={list?.queue || tab === 'settings' ? adminHref('todo') : undefined}
          action={
            <>
              {tab === 'settings' ? null : <Link to={adminHref('settings')} aria-label="Settings" className={HEADER_LINK}><Settings className="size-5" aria-hidden="true" /></Link>}
              <Link to="/profile" aria-label="Profile" className={HEADER_LINK}><UserRound className="size-5" aria-hidden="true" /></Link>
            </>
          }
        />
        {choices.length > 1 ? (
          <Choices className="px-4 pt-4" label={title} value={tab} options={choices} onChange={(next) => (problems ? void navigate(adminHref(next), { replace: true }) : open(next))} />
        ) : null}
        {screen()}
      </div>
    </div>
  )
}
