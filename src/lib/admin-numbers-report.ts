import { api } from '@/services/api'
import type {
  AdminApplicationDTO,
  AdminGigDTO,
  AdminNumbersDTO,
  AdminProductDTO,
  AdminReportDTO,
  AdminStayDTO,
  AdminTopupRequestDTO,
  AdminUserDTO,
  MerchantOrderDTO,
  Page,
  ReportStatus,
} from '@/types'
import { DEFAULT_ADMIN_DATE_RANGE, getAdminDateRangeBounds } from '@/components/admin/AdminDateRangeFilter'
import { monthlyRows, totals } from '@/lib/admin-numbers'
import { ORDER_STATUS_LABELS } from '@/lib/admin-orders'
import { reportSubject } from '@/lib/chat-photo'
import { manilaDateKey } from '@/lib/date-time'
import {
  APPLICATION_STATUS_LABELS,
  CATEGORY_LABELS,
  COMPENSATION_TYPE_LABELS,
  formatLocation,
  formatSchedule,
  JOB_STATUS_LABELS,
  PAYMENT_LABELS,
  STAY_STATUS_LABELS,
  TIMING_LABELS,
} from '@/lib/format'
import {
  createAdminWorkbookSheet,
  excelDate,
  exportAdminWorkbook,
  type AdminReportColumn,
  type AdminWorkbookSummaryRow,
} from '@/lib/admin-xlsx'

const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  PENDING: 'Pending',
  APPEALED: 'Appealed',
  REFUNDED: 'Refunded',
  RESOLVED: 'Resolved',
  REJECTED: 'Rejected',
}

async function loadAllPages<T>(loadPage: (page: number, size: number) => Promise<Page<T>>) {
  const pageSize = 100
  const firstPage = await loadPage(0, pageSize)
  const rows = [...firstPage.content]
  for (let page = 1; page < firstPage.totalPages; page += 1) {
    const nextPage = await loadPage(page, pageSize)
    rows.push(...nextPage.content)
  }
  return rows
}

const userColumns: AdminReportColumn<AdminUserDTO>[] = [
  { header: 'User ID', key: 'id', width: 14, value: (user) => user.id },
  { header: 'Full name', key: 'fullName', width: 28, value: (user) => user.fullName ?? '' },
  { header: 'First name', key: 'firstName', width: 20, value: (user) => user.firstName ?? '' },
  { header: 'Last name', key: 'lastName', width: 20, value: (user) => user.lastName ?? '' },
  { header: 'Email', key: 'email', width: 34, value: (user) => user.email ?? '' },
  { header: 'Role', key: 'role', width: 14, value: (user) => user.role },
  { header: 'Account status', key: 'enabled', width: 18, value: (user) => user.enabled ? 'Active' : 'Suspended' },
  { header: 'Location', key: 'location', width: 32, value: (user) => formatLocation(user.barangay, user.city) },
  { header: 'Has profile photo', key: 'hasProfilePhoto', width: 18, value: (user) => user.profileImage ? 'Yes' : 'No' },
  { header: 'GigCoins', key: 'gigCoins', width: 16, numFmt: '#,##0', value: (user) => user.gigCoins },
  { header: 'Completed gigs', key: 'completedGigs', width: 18, numFmt: '#,##0', value: (user) => user.completedGigs },
  { header: 'Rating average', key: 'ratingAverage', width: 18, numFmt: '0.00', value: (user) => user.ratingAverage },
  { header: 'Joined at', key: 'createdAt', width: 24, numFmt: 'mmm d, yyyy h:mm AM/PM', value: (user) => excelDate(user.createdAt) },
]

const gigColumns: AdminReportColumn<AdminGigDTO>[] = [
  { header: 'Gig ID', key: 'id', width: 14, value: (gig) => gig.id },
  { header: 'Title', key: 'title', width: 34, value: (gig) => gig.title },
  { header: 'Description', key: 'description', width: 56, value: (gig) => gig.description },
  { header: 'Category', key: 'category', width: 24, value: (gig) => CATEGORY_LABELS[gig.category] },
  { header: 'Status', key: 'status', width: 18, value: (gig) => JOB_STATUS_LABELS[gig.status] },
  {
    header: 'Schedule',
    key: 'timing',
    width: 30,
    value: (gig) => gig.timing === 'SCHEDULED' && gig.scheduledAt
      ? `${TIMING_LABELS[gig.timing]} — ${formatSchedule(gig)}`
      : TIMING_LABELS[gig.timing],
  },
  { header: 'Scheduled at', key: 'scheduledAt', width: 24, numFmt: 'mmm d, yyyy h:mm AM/PM', value: (gig) => excelDate(gig.scheduledAt) },
  { header: 'Location', key: 'location', width: 32, value: (gig) => formatLocation(gig.barangay, gig.city) },
  { header: 'Landmark', key: 'landmark', width: 32, value: (gig) => gig.landmark ?? '' },
  { header: 'Estimated duration', key: 'estimatedDuration', width: 24, value: (gig) => gig.estimatedDuration ?? '' },
  { header: 'Budget (₱)', key: 'amount', width: 16, numFmt: '₱#,##0.00', value: (gig) => gig.amount },
  { header: 'Compensation type', key: 'compensationType', width: 22, value: (gig) => COMPENSATION_TYPE_LABELS[gig.compensationType] },
  { header: 'Payment methods', key: 'paymentMethods', width: 26, value: (gig) => (gig.paymentMethods ?? []).map((method) => PAYMENT_LABELS[method] ?? method).join(', ') },
  { header: 'Poster ID', key: 'posterId', width: 14, value: (gig) => gig.poster?.id ?? null },
  { header: 'Poster', key: 'posterName', width: 26, value: (gig) => gig.posterName ?? '' },
  { header: 'Poster email', key: 'posterEmail', width: 32, value: (gig) => gig.posterEmail ?? '' },
  { header: 'Poster phone', key: 'posterPhone', width: 20, value: (gig) => gig.posterPhone ?? '' },
  { header: 'Poster account status', key: 'posterEnabled', width: 22, value: (gig) => gig.posterEnabled == null ? '' : gig.posterEnabled ? 'Active' : 'Suspended' },
  { header: 'Assigned gigster', key: 'assignedGigsterName', width: 26, value: (gig) => gig.assignedGigsterName ?? '' },
  { header: 'Assigned gigster email', key: 'assignedGigsterEmail', width: 32, value: (gig) => gig.assignedGigsterEmail ?? '' },
  { header: 'Assigned gigster phone', key: 'assignedGigsterPhone', width: 24, value: (gig) => gig.assignedGigsterPhone ?? '' },
  { header: 'Assignment status', key: 'assignedApplicationStatus', width: 22, value: (gig) => gig.assignedApplicationStatus ? APPLICATION_STATUS_LABELS[gig.assignedApplicationStatus] : '' },
  { header: 'Applicants', key: 'applicantCount', width: 14, numFmt: '#,##0', value: (gig) => gig.applicantCount },
  { header: 'Accepted application ID', key: 'acceptedApplicationId', width: 24, value: (gig) => gig.acceptedApplicationId },
  { header: 'Negotiable', key: 'isNegotiable', width: 14, value: (gig) => gig.isNegotiable ? 'Yes' : 'No' },
  { header: 'Image count', key: 'imageCount', width: 14, value: (gig) => gig.images?.length ?? 0 },
  { header: 'Created at', key: 'createdAt', width: 24, numFmt: 'mmm d, yyyy h:mm AM/PM', value: (gig) => excelDate(gig.createdAt) },
  { header: 'Updated at', key: 'updatedAt', width: 24, numFmt: 'mmm d, yyyy h:mm AM/PM', value: (gig) => excelDate(gig.updatedAt) },
  { header: 'Report ID', key: 'reportId', width: 14, value: (gig) => gig.reportId ?? null },
  { header: 'Reported at', key: 'reportedAt', width: 24, numFmt: 'mmm d, yyyy h:mm AM/PM', value: (gig) => excelDate(gig.reportedAt) },
  { header: 'Appeal deadline', key: 'appealDeadline', width: 24, numFmt: 'mmm d, yyyy h:mm AM/PM', value: (gig) => excelDate(gig.appealDeadline) },
  { header: 'GigCoin refunded', key: 'gigCoinRefunded', width: 18, value: (gig) => gig.gigCoinRefunded == null ? '' : gig.gigCoinRefunded ? 'Yes' : 'No' },
  { header: 'Refunded at', key: 'refundedAt', width: 24, numFmt: 'mmm d, yyyy h:mm AM/PM', value: (gig) => excelDate(gig.refundedAt) },
]

const applicationColumns: AdminReportColumn<AdminApplicationDTO>[] = [
  { header: 'Application ID', key: 'id', width: 16, value: (application) => application.id },
  { header: 'Gig ID', key: 'gigId', width: 14, value: (application) => application.gigId },
  { header: 'Gig title', key: 'gigTitle', width: 32, value: (application) => application.gigTitle ?? '' },
  { header: 'Gig status', key: 'gigStatus', width: 18, value: (application) => application.gigStatus ? JOB_STATUS_LABELS[application.gigStatus] : '' },
  { header: 'Location', key: 'location', width: 32, value: (application) => formatLocation(application.barangay, application.city) },
  { header: 'Gigster', key: 'applicantName', width: 26, value: (application) => application.applicantName ?? '' },
  { header: 'Gigster ID', key: 'applicantId', width: 14, value: (application) => application.applicantId },
  { header: 'Gigster email', key: 'applicantEmail', width: 32, value: (application) => application.applicantEmail ?? '' },
  { header: 'Client', key: 'posterName', width: 26, value: (application) => application.posterName ?? '' },
  { header: 'Client ID', key: 'posterId', width: 14, value: (application) => application.posterId },
  { header: 'Client email', key: 'posterEmail', width: 32, value: (application) => application.posterEmail ?? '' },
  { header: 'Rate (₱)', key: 'gigAmount', width: 16, numFmt: '₱#,##0.00', value: (application) => application.gigAmount },
  { header: 'Compensation type', key: 'compensationType', width: 22, value: (application) => application.compensationType ? COMPENSATION_TYPE_LABELS[application.compensationType] : '' },
  { header: 'Application status', key: 'status', width: 22, value: (application) => APPLICATION_STATUS_LABELS[application.status] },
  { header: 'Applied at', key: 'createdAt', width: 24, numFmt: 'mmm d, yyyy h:mm AM/PM', value: (application) => excelDate(application.createdAt) },
]

const reportColumns: AdminReportColumn<AdminReportDTO>[] = [
  { header: 'Report ID', key: 'id', width: 14, value: (report) => report.id },
  { header: 'Reporter ID', key: 'reporterId', width: 14, value: (report) => report.reporterId },
  { header: 'Gig ID', key: 'jobId', width: 14, value: (report) => report.jobId },
  { header: 'Application ID', key: 'applicationId', width: 18, value: (report) => report.applicationId },
  { header: 'Gig title', key: 'jobTitle', width: 32, value: (report) => report.jobTitle ?? '' },
  { header: 'Stay or order', key: 'subject', width: 20, value: (report) => reportSubject(report) ?? '' },
  { header: 'Reporter', key: 'reporterName', width: 26, value: (report) => report.reporterName ?? '' },
  { header: 'Target user ID', key: 'targetUserId', width: 18, value: (report) => report.targetUserId },
  { header: 'Target', key: 'targetName', width: 26, value: (report) => report.targetName ?? '' },
  { header: 'Report type', key: 'type', width: 18, value: (report) => report.type === 'CHAT_REPORT' ? 'Chat Report' : 'Gig Report' },
  { header: 'Chat thread ID', key: 'chatThreadId', width: 18, value: (report) => report.chatThreadId ?? '' },
  { header: 'Reason', key: 'reason', width: 48, value: (report) => report.reason },
  { header: 'Reporter details', key: 'note', width: 40, value: (report) => report.note ?? '' },
  { header: 'Chat excerpt', key: 'chatSnapshot', width: 64, value: (report) => report.chatSnapshot ?? '' },
  { header: 'Admin note', key: 'adminNote', width: 40, value: (report) => report.adminNote ?? '' },
  { header: 'Status', key: 'status', width: 18, value: (report) => REPORT_STATUS_LABELS[report.status] },
  { header: 'Reported at', key: 'reportedAt', width: 24, numFmt: 'mmm d, yyyy h:mm AM/PM', value: (report) => excelDate(report.reportedAt) },
  { header: 'Appeal filed at', key: 'appealedAt', width: 24, numFmt: 'mmm d, yyyy h:mm AM/PM', value: (report) => excelDate(report.appealedAt) },
  { header: 'Appeal reason', key: 'appealReason', width: 48, value: (report) => report.appealReason ?? '' },
  { header: 'Appeal status', key: 'appealStatus', width: 18, value: (report) => report.appealStatus ?? '' },
  { header: 'Appeal deadline', key: 'appealDeadline', width: 24, numFmt: 'mmm d, yyyy h:mm AM/PM', value: (report) => excelDate(report.appealDeadline) },
  { header: 'Refunded', key: 'refunded', width: 14, value: (report) => report.refunded ? 'Yes' : 'No' },
  { header: 'Refunded at', key: 'refundedAt', width: 24, numFmt: 'mmm d, yyyy h:mm AM/PM', value: (report) => excelDate(report.refundedAt) },
]

const DATE_TIME = 'mmm d, yyyy h:mm AM/PM'

const monthColumns: AdminReportColumn<ReturnType<typeof monthlyRows>[number]>[] = [
  { header: 'Month', key: 'month', width: 14, value: (row) => row.month },
  { header: 'New users', key: 'newUsers', width: 14, numFmt: '#,##0', value: (row) => row.newUsers },
  { header: 'Completed', key: 'completed', width: 14, numFmt: '#,##0', value: (row) => row.completed },
  { header: 'Gigs', key: 'gigs', width: 12, numFmt: '#,##0', value: (row) => row.gigs },
  { header: 'Services', key: 'services', width: 12, numFmt: '#,##0', value: (row) => row.services },
  { header: 'Orders', key: 'orders', width: 12, numFmt: '#,##0', value: (row) => row.orders },
  { header: 'Stays', key: 'stays', width: 12, numFmt: '#,##0', value: (row) => row.stays },
  { header: 'Value done (₱)', key: 'value', width: 18, numFmt: '₱#,##0.00', value: (row) => row.value },
  { header: 'Delivery fees (₱)', key: 'deliveryFees', width: 18, numFmt: '₱#,##0.00', value: (row) => row.deliveryFees },
  { header: 'Fees earned (GC)', key: 'feesGc', width: 18, numFmt: '#,##0', value: (row) => row.feesGc },
  { header: 'Money received (₱)', key: 'moneyPhp', width: 20, numFmt: '₱#,##0.00', value: (row) => row.moneyPhp },
]

const orderColumns: AdminReportColumn<MerchantOrderDTO>[] = [
  { header: 'Order', key: 'id', width: 12, value: (order) => order.id },
  { header: 'Store', key: 'store', width: 28, value: (order) => order.merchantName },
  { header: 'Customer', key: 'customer', width: 28, value: (order) => order.clientName },
  { header: 'Rider', key: 'rider', width: 28, value: (order) => order.rider?.name ?? '' },
  { header: 'Items', key: 'items', width: 48, value: (order) => order.items.map((item) => `${item.quantity} x ${item.productName}`).join(', ') },
  { header: 'Items total (₱)', key: 'itemSubtotal', width: 18, numFmt: '₱#,##0.00', value: (order) => order.itemSubtotal },
  { header: 'Delivery fee (₱)', key: 'deliveryFee', width: 18, numFmt: '₱#,##0.00', value: (order) => order.deliveryFee },
  { header: 'Total (₱)', key: 'total', width: 16, numFmt: '₱#,##0.00', value: (order) => order.totalPayable },
  { header: 'Payment', key: 'payment', width: 18, value: (order) => order.paymentMethod === 'COD' ? 'Cash on delivery' : 'GCash' },
  { header: 'Status', key: 'status', width: 22, value: (order) => ORDER_STATUS_LABELS[order.status] },
  { header: 'Area', key: 'area', width: 28, value: (order) => formatLocation(order.barangay, order.city) },
  { header: 'Ordered at', key: 'createdAt', width: 24, numFmt: DATE_TIME, value: (order) => excelDate(order.createdAt) },
  { header: 'Delivered at', key: 'deliveredAt', width: 24, numFmt: DATE_TIME, value: (order) => excelDate(order.deliveredAt) },
]

const stayColumns: AdminReportColumn<AdminStayDTO>[] = [
  { header: 'Stay', key: 'id', width: 12, value: (stay) => stay.id },
  { header: 'Property', key: 'property', width: 30, value: (stay) => stay.propertyName },
  { header: 'Room', key: 'room', width: 24, value: (stay) => stay.roomTypeName },
  { header: 'Rooms booked', key: 'quantity', width: 14, value: (stay) => stay.quantity },
  { header: 'Guest', key: 'guest', width: 28, value: (stay) => stay.guestName },
  { header: 'Owner', key: 'owner', width: 28, value: (stay) => stay.ownerName },
  { header: 'Check-in', key: 'checkIn', width: 14, value: (stay) => stay.checkIn },
  { header: 'Check-out', key: 'checkOut', width: 14, value: (stay) => stay.checkOut },
  { header: 'Price (₱)', key: 'price', width: 16, numFmt: '₱#,##0.00', value: (stay) => stay.totalPrice },
  { header: 'Payment', key: 'payment', width: 18, value: (stay) => PAYMENT_LABELS[stay.paymentMethod] ?? stay.paymentMethod },
  { header: 'Status', key: 'status', width: 18, value: (stay) => STAY_STATUS_LABELS[stay.status] },
  { header: 'Booked at', key: 'createdAt', width: 24, numFmt: DATE_TIME, value: (stay) => excelDate(stay.createdAt) },
]

const topupColumns: AdminReportColumn<AdminTopupRequestDTO>[] = [
  { header: 'Top-up', key: 'id', width: 12, value: (topup) => topup.id },
  { header: 'User', key: 'user', width: 28, value: (topup) => topup.userName ?? '' },
  { header: 'Amount (₱)', key: 'amountPhp', width: 16, numFmt: '₱#,##0.00', value: (topup) => topup.amountPhp },
  { header: 'GigCoins', key: 'gigcoins', width: 14, numFmt: '#,##0', value: (topup) => topup.gigcoinsAmount },
  { header: 'Reference', key: 'reference', width: 24, value: (topup) => topup.referenceNumber },
  { header: 'Status', key: 'status', width: 16, value: (topup) => topup.status },
  { header: 'Asked at', key: 'createdAt', width: 24, numFmt: DATE_TIME, value: (topup) => excelDate(topup.createdAt) },
  { header: 'Reviewed at', key: 'reviewedAt', width: 24, numFmt: DATE_TIME, value: (topup) => excelDate(topup.reviewedAt) },
  { header: 'Reviewed by', key: 'reviewedBy', width: 24, value: (topup) => topup.reviewedByName ?? '' },
]

const productColumns: AdminReportColumn<AdminProductDTO>[] = [
  { header: 'Product', key: 'name', width: 34, value: (product) => product.name },
  { header: 'Store', key: 'store', width: 28, value: (product) => product.merchantName },
  { header: 'Price (₱)', key: 'price', width: 16, numFmt: '₱#,##0.00', value: (product) => product.price },
  { header: 'Stock', key: 'stock', width: 16, value: (product) => product.inStock ? 'In stock' : 'Out of stock' },
  { header: 'Last changed', key: 'updatedAt', width: 24, numFmt: DATE_TIME, value: (product) => excelDate(product.updatedAt) },
]

const areaColumns: AdminReportColumn<AdminNumbersDTO['areas'][number]>[] = [
  { header: 'Barangay', key: 'barangay', width: 28, value: (row) => row.barangay },
  { header: 'City', key: 'city', width: 28, value: (row) => row.city },
  { header: 'Users', key: 'users', width: 14, numFmt: '#,##0', value: (row) => row.users },
  { header: 'Completed', key: 'completed', width: 16, numFmt: '#,##0', value: (row) => row.completed },
]

/** For internal use: the same figures as the Numbers screen, plus the records behind them with customer details. */
export async function exportAdminNumbersReport(numbers: AdminNumbersDTO, period: string) {
  // Lists hold what was made in the period. All time with no Count from date is the only open one.
  const bounds = getAdminDateRangeBounds(period === 'All time' && !numbers.countFrom
    ? DEFAULT_ADMIN_DATE_RANGE
    : { preset: 'CUSTOM_DATE', startDate: numbers.from, endDate: numbers.to })
  const inPeriod = (createdAt: string | null) => {
    const day = manilaDateKey(createdAt) ?? ''
    return !bounds.startDate || (day >= numbers.from && day <= numbers.to)
  }
  const [overview, users, gigs, applications, reports, orders, stays, topups, products] = await Promise.all([
    api.admin.overview(),
    loadAllPages((page, size) => api.admin.users({ ...bounds, page, size })),
    loadAllPages((page, size) => api.admin.gigs({ ...bounds, page, size })),
    loadAllPages((page, size) => api.admin.applications({ ...bounds, page, size })),
    loadAllPages((page, size) => api.admin.reports({ ...bounds, page, size })),
    loadAllPages((page, size) => api.admin.orders({ ...bounds, page, size })),
    loadAllPages((page, size) => api.admin.stays({ page, size })).then((rows) => rows.filter((row) => inPeriod(row.createdAt))),
    loadAllPages((page, size) => api.admin.topups({ page, size })).then((rows) => rows.filter((row) => inPeriod(row.createdAt))),
    loadAllPages((page, size) => api.admin.products({ page, size })),
  ])
  const t = totals(numbers)
  const count = (label: string, value: number): AdminWorkbookSummaryRow => ({ label, value, numFmt: '#,##0' })
  const pesos = (label: string, value: number): AdminWorkbookSummaryRow => ({ label, value, numFmt: '₱#,##0.00' })

  return exportAdminWorkbook({
    reportName: 'wegotcha in numbers (internal)',
    fileName: 'wegotcha-numbers',
    summarySheetName: 'Summary',
    summaryRows: [
      { label: 'Made at', value: excelDate(new Date()), numFmt: DATE_TIME },
      { label: 'Period', value: `${period}: ${numbers.from} to ${numbers.to}` },
      { label: 'Counted from', value: numbers.countFrom ?? 'Everything. Test data may be included.' },
      count('New users', t.newUsers),
      count('Total users', numbers.totalUsers),
      count('People who used it', numbers.peopleWhoUsedIt),
      count('Completed', t.completed),
      count('Completed: gigs', t.gigs),
      count('Completed: services', t.services),
      count('Completed: orders', t.orders),
      count('Completed: stays', t.stays),
      { label: 'Success rate', value: t.successRate === null ? 'No finished work yet' : `${t.successRate}%` },
      pesos('Value done (₱)', t.value),
      pesos('Delivery fees (₱)', t.deliveryFees),
      count('Fees earned (GigCoins)', t.feesGc),
      pesos('Money received (₱)', t.moneyPhp),
      { label: 'Average rating', value: numbers.averageRating ?? 'No reviews yet', numFmt: '0.0' },
      count('Reviews', numbers.ratingCount),
      count('Today: stores', numbers.partners.stores),
      count('Today: services', numbers.partners.services),
      count('Today: properties', numbers.partners.properties),
      count('Today: riders', numbers.partners.riders),
      count('Today: suspended users', overview.suspendedUsers),
      count('Today: open gigs', overview.openGigs),
      count('Today: gigs in progress', overview.inProgressGigs),
      count('Today: GigCoins held by users', overview.totalGigCoinsInCirculation),
    ],
    sheets: [
      createAdminWorkbookSheet('Numbers by month', monthColumns, monthlyRows(numbers.days)),
      createAdminWorkbookSheet('Barangays', areaColumns, numbers.areas),
      createAdminWorkbookSheet('Users', userColumns, users),
      createAdminWorkbookSheet('Gigs', gigColumns, gigs),
      createAdminWorkbookSheet('Applications', applicationColumns, applications),
      createAdminWorkbookSheet('Store orders', orderColumns, orders),
      createAdminWorkbookSheet('Stays', stayColumns, stays),
      createAdminWorkbookSheet('Top-ups', topupColumns, topups),
      createAdminWorkbookSheet('Products', productColumns, products),
      createAdminWorkbookSheet('Disputes', reportColumns, reports),
    ],
  })
}
