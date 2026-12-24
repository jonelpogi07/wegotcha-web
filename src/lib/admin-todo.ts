import type { AdminOverviewDTO } from '@/types'
import type { AdminTab } from './admin-nav.ts'

export type TodoRow = { label: string; count: number; tab: AdminTab; show?: string }

/** What waits for an admin, most urgent first. `clear` names the queues that are empty. */
export function todoRows(o: Partial<AdminOverviewDTO>): { waiting: TodoRow[]; clear: string[]; total: number } {
  const disputes = o.pendingDisputes ?? 0
  const complaints = o.pendingComplaints ?? 0
  const rows: TodoRow[] = [
    disputes > 0 || complaints === 0
      ? {
          label: 'Problems to solve',
          count: disputes + complaints,
          tab: 'disputes',
          show: disputes > (o.pendingAppealsCount ?? 0) ? 'PENDING' : 'APPEALED',
        }
      : { label: 'Problems to solve', count: complaints, tab: 'reports' },
    { label: 'Orders to check', count: o.ordersToCheck ?? 0, tab: 'orders', show: 'check' },
    { label: 'IDs to check', count: o.pendingIdChecks ?? 0, tab: 'ids' },
    { label: 'Phone codes to send', count: o.pendingPhoneChecks ?? 0, tab: 'phones' },
    { label: 'Top-ups to approve', count: o.pendingTopups ?? 0, tab: 'topups', show: 'waiting' },
    { label: 'Riders to review', count: o.pendingRiders ?? 0, tab: 'riders' },
    { label: 'Stores to review', count: o.pendingMerchants ?? 0, tab: 'merchants', show: 'waiting' },
    { label: 'Services to review', count: o.pendingServiceProviders ?? 0, tab: 'services', show: 'waiting' },
    { label: 'Properties to review', count: o.pendingProperties ?? 0, tab: 'properties', show: 'waiting' },
  ]
  return {
    waiting: rows.filter((row) => row.count > 0),
    clear: rows.filter((row) => row.count === 0).map((row) => row.label),
    total: rows.reduce((sum, row) => sum + row.count, 0),
  }
}
