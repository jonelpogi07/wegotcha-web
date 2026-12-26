// The admin menu. Server alerts link to /admin?tab=<id>, so these ids must stay. No `@/` imports: node --test cannot resolve the alias.
export type AdminTab =
  | 'todo' | 'disputes' | 'reports' | 'ids' | 'phones' | 'topups' | 'help'
  | 'numbers'
  | 'gigs' | 'applications' | 'orders' | 'stays'
  | 'users' | 'riders'
  | 'merchants' | 'products' | 'services' | 'properties'
  | 'crashes'
  | 'promos'
  | 'settings'

/** `queue` lists open from a To do row, so they get a Back link instead of a place in the choice row. */
type AdminList = { id: AdminTab; label: string; queue?: true }
export type AdminSection = { id: string; label: string; tabs: AdminList[] }

export const SECTIONS: AdminSection[] = [
  {
    id: 'todo',
    label: 'To do',
    tabs: [
      { id: 'todo', label: 'To do' },
      { id: 'disputes', label: 'Disputes', queue: true },
      { id: 'reports', label: 'Complaints', queue: true },
      { id: 'ids', label: 'IDs', queue: true },
      { id: 'phones', label: 'Phone codes', queue: true },
      { id: 'topups', label: 'Top-ups', queue: true },
      { id: 'help', label: 'Help messages', queue: true },
      { id: 'crashes', label: 'App problems', queue: true },
    ],
  },
  { id: 'numbers', label: 'Numbers', tabs: [{ id: 'numbers', label: 'Numbers' }] },
  {
    id: 'activity',
    label: 'Activity',
    tabs: [
      { id: 'gigs', label: 'Gigs' },
      { id: 'applications', label: 'Applications' },
      { id: 'orders', label: 'Orders' },
      { id: 'stays', label: 'Stays' },
    ],
  },
  {
    id: 'people',
    label: 'People',
    tabs: [
      { id: 'users', label: 'Users' },
      { id: 'riders', label: 'Riders' },
      { id: 'promos', label: 'Promo codes' },
    ],
  },
  {
    id: 'listings',
    label: 'Listings',
    tabs: [
      { id: 'merchants', label: 'Stores' },
      { id: 'products', label: 'Products' },
      { id: 'services', label: 'Services' },
      { id: 'properties', label: 'Properties' },
    ],
  },
]

export const sectionOf = (tab: AdminTab) => SECTIONS.find((section) => section.tabs.some((item) => item.id === tab))

/** `show` narrows the list the tab opens with, for example only what waits. */
export function readAdminUrl(search: string): { tab: AdminTab; show?: string } {
  const params = new URLSearchParams(search)
  const tab = params.get('tab') as AdminTab
  const known = tab === 'settings' || sectionOf(tab) !== undefined
  return known ? { tab, show: params.get('show') ?? undefined } : { tab: 'todo' }
}

export const adminHref = (tab: AdminTab, show?: string) => `/admin?tab=${tab}${show ? `&show=${show}` : ''}`
