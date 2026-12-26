import { t } from '@/lib/t'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ChevronRight, Download } from 'lucide-react'
import { AdminDateRangeFilter, describeAdminDateRange, type AdminDateRangeValue } from '@/components/admin/AdminDateRangeFilter'
import { Button } from '@/components/ui/button'
import { useEarnings, useLedger, useSchedule } from '@/hooks/use-api'
import { createAdminWorkbookSheet, excelDate, exportAdminWorkbook } from '@/lib/admin-xlsx'
import { presetToDayRange } from '@/lib/date-range-presets'
import { formatManilaDateTime, manilaDateKey } from '@/lib/date-time'
import { compareText, earningsLink, entryText, eventText, scheduleGroups, shownKinds, totalsOf, workKindParam, WORK_KIND_LABELS, type EarningsDTO, type EarningsEntry, type EarningsPeriod, type ScheduleEvent, type WorkKind } from '@/lib/earnings'
import { formatPeso } from '@/lib/rider-order'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'
import { BrandLoader } from '@/components/brand-loader'

/** Profile > Earnings and schedule: what this person earned and what is coming, over all their work. */
export function EarningsSection() {
  const [range, setRange] = useState<AdminDateRangeValue>({ preset: 'THIS_MONTH', startDate: '', endDate: '' })
  const [params] = useSearchParams()
  const linked = workKindParam(params.get('kind'))
  const [kind, setKind] = useState<WorkKind | null>(linked)
  const [view, setView] = useState<'schedule' | 'ledger'>(linked ? 'ledger' : 'schedule')
  const period = useMemo(() => presetToDayRange(range.preset, range), [range])
  const earnings = useEarnings(period)
  const schedule = useSchedule()
  const kinds = earnings.data?.kinds ?? []
  const events = schedule.data ?? []
  const chips = shownKinds(kinds, events)
  // The chosen kind can be missing from another period; it stays chosen, so it stays visible.
  if (kind && !chips.includes(kind)) chips.push(kind)
  const total = totalsOf(kinds, kind)
  const change = earnings.data?.compared ? compareText(total.kept, total.previousKept, period, manilaDateKey(new Date()) ?? undefined) : null

  return (
    <>
      <AdminDateRangeFilter value={range} onChange={setRange} />

      <section aria-label={t('Earnings')} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
        {earnings.error && !earnings.data ? (
          <Problem text={t('Could not load your earnings.')} retry={() => void earnings.mutate()} />
        ) : (
          <>
            <div>
              <p className="text-3xl font-extrabold tabular-nums text-success-ink">{earnings.data ? formatPeso(total.kept) : '…'}</p>
              <p className="text-sm text-muted-foreground">{t('You keep{0}', kind ? ' ' + t('from {0}', WORK_KIND_LABELS[kind].toLowerCase()) : '')}</p>
              {change ? <p className="mt-1 text-sm">{change}</p> : null}
            </div>
            <dl className="grid grid-cols-3 gap-3 border-t border-border pt-3">
              <Stat label={t('Earned')} value={earnings.data ? formatPeso(total.paid) : '…'} />
              <Stat label={t('System fees')} value={earnings.data ? `${total.fees.toLocaleString('en-US')} GigCoins` : '…'} />
              <Stat label={t('Finished')} value={earnings.data ? String(total.jobs) : '…'} />
            </dl>
            {total.toReturn > 0 ? (
              <p className="rounded-xl bg-secondary p-3 text-sm">{t('Downpayments to return, if you have not yet:')}{' '}<strong>{formatPeso(total.toReturn)}</strong></p>
            ) : null}
          </>
        )}
      </section>

      {chips.length > 1 ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('Kind of work')}>
          {[null, ...chips].map((k) => (
            <button
              key={k ?? 'ALL'}
              type="button"
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
              className={cn(
                'min-h-11 rounded-full border px-4 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                kind === k ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)]' : 'border-border bg-card',
              )}
            >
              {k ? `${WORK_KIND_LABELS[k]}${earnings.data ? ` ${formatPeso(totalsOf(kinds, k).kept)}` : ''}` : t('All work')}
            </button>
          ))}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-1 rounded-xl bg-secondary p-1" role="group" aria-label={t('View')}>
        {(['schedule', 'ledger'] as const).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            onClick={() => setView(v)}
            className={cn('min-h-11 rounded-lg text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50', view === v ? 'bg-card shadow-sm' : 'text-muted-foreground')}
          >
            {v === 'schedule' ? t('Schedule') : t('Ledger')}
          </button>
        ))}
      </div>

      {view === 'schedule' ? (
        schedule.isLoading ? <Loading />
        : schedule.error && !schedule.data ? <Problem text={t('Could not load your schedule.')} retry={() => void schedule.mutate()} />
        : <Schedule events={kind ? events.filter((e) => e.kind === kind) : events} />
      ) : (
        <Ledger key={`${period.from}${period.to}${kind}`} period={period} kind={kind} />
      )}

      <ExcelButton range={range} period={period} kind={kind} earnings={earnings.data} events={schedule.data} />
      <p className="text-xs text-muted-foreground">{t('Amounts are the agreed prices of finished work. Check your cash and GCash for what you really received.')}</p>
    </>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col-reverse justify-end">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-bold tabular-nums">{value}</dd>
    </div>
  )
}

function Loading() {
  return <div className="flex justify-center py-8" role="status" aria-label={t('Loading')}><BrandLoader /></div>
}

function Problem({ text, retry }: { text: string; retry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-2 text-sm">
      <p>{text}</p>
      <Button variant="outline" className="h-11" onClick={retry}>{t('Try again')}</Button>
    </div>
  )
}

function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-2xl border border-dashed border-border px-6 py-8 text-center">
      <p className="font-semibold">{title}</p>
      <p className="text-sm text-muted-foreground">{body}</p>
    </div>
  )
}

const rowClass = 'flex items-start gap-3 p-3 outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'
const listClass = 'divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card'

function Schedule({ events }: { events: ScheduleEvent[] }) {
  const groups = scheduleGroups(events, manilaDateKey(new Date()) ?? '')
  if (groups.length === 0) return <Empty title={t('Nothing scheduled')} body={t('New bookings, orders and deliveries will show here.')} />
  return groups.map((g) => (
    <section key={g.title} className="flex flex-col gap-2">
      <h2 className="text-sm font-bold">{g.title}</h2>
      <ul className={listClass}>
        {g.events.map((e) => {
          const t = eventText(e)
          return (
            <li key={e.kind + e.id + e.event}>
              <Link to={earningsLink(e.kind, e.id)} className={rowClass}>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{t.label}</span>
                  <span className="block text-sm break-words">{[e.person, e.title].filter(Boolean).join(' · ')}</span>
                  <span className="block text-xs text-muted-foreground">{[t.when, e.detail, t.money].filter(Boolean).join(' · ')}</span>
                </span>
                <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  ))
}

function Ledger({ period, kind }: { period: EarningsPeriod; kind: WorkKind | null }) {
  const { entries, error, isLoading, hasMore, loadMore, isLoadingMore, mutate } = useLedger(period, kind)
  if (isLoading) return <Loading />
  if (error && entries.length === 0) return <Problem text={t('Could not load your ledger.')} retry={() => void mutate()} />
  if (entries.length === 0) return <Empty title={t('No finished work in this period')} body={t('Choose a longer period to see more.')} />
  return (
    <div className="flex flex-col gap-3">
      <ul className={listClass} aria-label={t('Ledger')}>
        {entries.map((e) => {
          const t = entryText(e)
          return (
            <li key={e.kind + e.id}>
              <Link to={earningsLink(e.kind, e.id)} className={rowClass}>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold break-words">{e.title}</span>
                  <span className="block text-xs text-muted-foreground">{[formatManilaDateTime(e.at, { month: 'short', day: 'numeric', year: 'numeric' }), e.person].filter(Boolean).join(' · ')}</span>
                  {t.how ? <span className="block text-xs text-muted-foreground">{t.how}</span> : null}
                  {t.note ? <span className="block text-xs font-semibold">{t.note}</span> : null}
                </span>
                <span className={cn('shrink-0 text-sm font-bold tabular-nums', e.paid === 0 && 'text-muted-foreground')}>{t.kept}</span>
              </Link>
            </li>
          )
        })}
      </ul>
      {error ? <p role="alert" className="text-sm">{t('Could not load more. Please try again.')}</p> : null}
      {hasMore ? (
        <Button variant="outline" className="h-11" onClick={loadMore} disabled={isLoadingMore}>{isLoadingMore ? t('Loading...') : t('Load more')}</Button>
      ) : null}
    </div>
  )
}

function ExcelButton({ range, period, kind, earnings, events }: { range: AdminDateRangeValue; period: EarningsPeriod; kind: WorkKind | null; earnings?: EarningsDTO; events?: ScheduleEvent[] }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)

  async function download() {
    if (!earnings || !events) return
    setBusy(true)
    setError(false)
    try {
      const rows: EarningsEntry[] = []
      for (let page = 0, pages = 1; page < pages; page++) {
        const next = await api.earnings.ledger({ ...period, kind: kind ?? undefined, page, size: 100 })
        rows.push(...next.content)
        pages = next.totalPages
      }
      const total = totalsOf(earnings.kinds, kind)
      const pesos = '"₱"#,##0.00'
      await exportAdminWorkbook({
        reportName: t('My earnings'), fileName: 'wegotcha-earnings', summarySheetName: t('Summary'), creator: 'wegotcha',
        summaryRows: [
          { label: t('Period'), value: describeAdminDateRange(range) },
          { label: t('Work'), value: kind ? WORK_KIND_LABELS[kind] : t('All work') },
          { label: t('You keep'), value: total.kept, numFmt: pesos },
          { label: t('Earned'), value: total.paid, numFmt: pesos },
          { label: t('System fees (GigCoins)'), value: total.fees, numFmt: '#,##0' },
          { label: t('Finished'), value: total.jobs, numFmt: '#,##0' },
          { label: t('Downpayments to return'), value: total.toReturn, numFmt: pesos },
          { label: t('Note'), value: t('Agreed prices of finished work, not proof that the money arrived.') },
        ],
        sheets: [
          createAdminWorkbookSheet(t('Ledger'), [
            { header: t('Date'), key: 'at', width: 22, numFmt: 'mmm d, yyyy h:mm AM/PM', value: (e) => excelDate(e.at) },
            { header: t('Work'), key: 'kind', width: 12, value: (e) => WORK_KIND_LABELS[e.kind] },
            { header: t('Number'), key: 'id', width: 10, value: (e) => e.id },
            { header: t('Title'), key: 'title', width: 32, value: (e) => e.title },
            { header: t('Customer'), key: 'person', width: 24, value: (e) => e.person },
            { header: t('Earned'), key: 'paid', width: 14, numFmt: pesos, value: (e) => e.paid },
            { header: t('Fee (GigCoins)'), key: 'fee', width: 16, value: (e) => e.fee },
            { header: t('You keep'), key: 'kept', width: 14, numFmt: pesos, value: (e) => e.paid - e.fee },
            { header: t('To return'), key: 'refund', width: 14, numFmt: pesos, value: (e) => e.refund },
            { header: t('Note'), key: 'note', width: 36, value: (e) => entryText(e).note ?? (e.hourly ? t('Hourly rate counted once') : '') },
          ], rows),
          createAdminWorkbookSheet(t('Schedule'), [
            { header: t('Date'), key: 'day', width: 14, value: (e) => e.day },
            { header: t('Time'), key: 'time', width: 12, value: (e) => e.time?.slice(0, 5) ?? null },
            { header: t('Work'), key: 'kind', width: 12, value: (e) => WORK_KIND_LABELS[e.kind] },
            { header: t('What'), key: 'event', width: 30, value: (e) => eventText(e).label },
            { header: t('Title'), key: 'title', width: 32, value: (e) => e.title },
            { header: t('Customer'), key: 'person', width: 24, value: (e) => e.person },
            { header: t('Details'), key: 'detail', width: 28, value: (e) => e.detail },
            { header: t('Amount'), key: 'amount', width: 14, numFmt: pesos, value: (e) => (e.event === 'CHECK_OUT' ? null : e.amount) },
          ], kind ? events.filter((e) => e.kind === kind) : events),
        ],
      })
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Button variant="outline" className="h-11" onClick={() => void download()} disabled={busy || !earnings || !events}>
        <Download className="size-4" aria-hidden="true" />{busy ? t('Preparing...') : t('Download Excel')}
      </Button>
      {error ? <p role="alert" className="text-sm">{t('Could not make the file. Please try again.')}</p> : null}
    </div>
  )
}
