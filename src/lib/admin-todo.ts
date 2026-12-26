import type { AdminOverviewDTO } from '@/types'
import type { AdminTab } from './admin-nav.ts'

export type TodoRow = { label: string; name: string; count: number; tab: AdminTab; show?: string }

/** What waits for an admin, most urgent first. `clear` holds the empty queues, whose history can still be opened. */
export function todoRows(o: Partial<AdminOverviewDTO>): { waiting: TodoRow[]; clear: TodoRow[]; total: number } {
  const disputes = o.pendingDisputes ?? 0
  const complaints = o.pendingComplaints ?? 0
  const rows: TodoRow[] = [
    disputes > 0 || complaints === 0
      ? {
          label: 'Problems to solve', name: 'Problems',
          count: disputes + complaints,
          tab: 'disputes',
          show: disputes > (o.pendingAppealsCount ?? 0) ? 'PENDING' : 'APPEALED',
        }
      : { label: 'Problems to solve', name: 'Problems', count: complaints, tab: 'reports' },
    { label: 'Orders to check', name: 'Orders', count: o.ordersToCheck ?? 0, tab: 'orders', show: 'check' },
    { label: 'IDs to check', name: 'IDs', count: o.pendingIdChecks ?? 0, tab: 'ids' },
    { label: 'Phone codes to send', name: 'Phone codes', count: o.pendingPhoneChecks ?? 0, tab: 'phones' },
    { label: 'Top-ups to approve', name: 'Top-ups', count: o.pendingTopups ?? 0, tab: 'topups', show: 'waiting' },
    { label: 'Help messages to answer', name: 'Help messages', count: o.openHelpRequests ?? 0, tab: 'help' },
    { label: 'Riders to review', name: 'Riders', count: o.pendingRiders ?? 0, tab: 'riders' },
    { label: 'Stores to review', name: 'Stores', count: o.pendingMerchants ?? 0, tab: 'merchants', show: 'waiting' },
    { label: 'Services to review', name: 'Services', count: o.pendingServiceProviders ?? 0, tab: 'services', show: 'waiting' },
    { label: 'Properties to review', name: 'Properties', count: o.pendingProperties ?? 0, tab: 'properties', show: 'waiting' },
    { label: 'App problems to fix', name: 'App problems', count: o.crashReports ?? 0, tab: 'crashes' },
  ]
  return {
    waiting: rows.filter((row) => row.count > 0),
    clear: rows.filter((row) => row.count === 0),
    total: rows.reduce((sum, row) => sum + row.count, 0),
  }
}
