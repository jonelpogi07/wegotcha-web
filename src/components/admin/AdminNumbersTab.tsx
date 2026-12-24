import { useState } from 'react'
import { CircleHelp, FileSpreadsheet, Loader2, Printer, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { DatePicker } from '@/components/ui/date-picker'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAdminNumbers } from '@/hooks/use-admin-api'
import {
  buckets as toBuckets, change, earlierRange, formatCount, formatDay, MEANINGS, PERIOD_LABELS, periodRange, totals,
  type Figure, type NumbersPeriod,
} from '@/lib/admin-numbers'
import { exportAdminNumbersReport } from '@/lib/admin-numbers-report'
import { formatPeso } from '@/lib/format'
import { cn } from '@/lib/utils'
import { AdminBars, USER_SERIES, WORK_SERIES } from './admin-bars'
import { AdminNumbersPrint } from './AdminNumbersPrint'
import { EmptyState, Loading } from './admin-shared'

/** How wegotcha is doing, with one written meaning per figure. */
export function AdminNumbersTab({ onOpenSettings }: { onOpenSettings: () => void }) {
  const [period, setPeriod] = useState<NumbersPeriod>('MONTH')
  const [custom, setCustom] = useState({ from: '', to: '' })
  const [exporting, setExporting] = useState(false)
  const range = periodRange(period, custom, new Date())
  const ready = period !== 'CUSTOM' || Boolean(custom.from && custom.to)
  const { data: numbers, error, isValidating, mutate } = useAdminNumbers(ready ? range : null)
  const earlier = numbers ? earlierRange(period, range, numbers.countFrom) : null
  const { data: compare, mutate: mutateCompare } = useAdminNumbers(earlier)

  async function downloadExcel() {
    if (!numbers) return
    setExporting(true)
    try {
      await exportAdminNumbersReport(numbers, PERIOD_LABELS[period])
      toast.success('Excel downloaded')
    } catch (cause) {
      toast.error('Could not make the Excel file', { description: cause instanceof Error ? cause.message : 'Please try again.' })
    } finally {
      setExporting(false)
    }
  }

  const controls = (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Select value={period} onValueChange={(value) => setPeriod((value as NumbersPeriod) ?? 'MONTH')}>
          <SelectTrigger aria-label="Period" className="data-[size=default]:h-11 md:max-w-60">
            <SelectValue>{PERIOD_LABELS[period]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(PERIOD_LABELS) as NumbersPeriod[]).map((item) => <SelectItem key={item} value={item}>{PERIOD_LABELS[item]}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          className="h-11"
          disabled={isValidating || !ready}
          onClick={() => { void mutate(); if (earlier) void mutateCompare() }}
        >
          <RefreshCw className={cn(isValidating && 'animate-spin motion-reduce:animate-none')} aria-hidden="true" />
          Refresh
        </Button>
      </div>
      {period === 'CUSTOM' ? (
        <div className="grid grid-cols-2 gap-2 md:max-w-md">
          <DatePicker value={custom.from} max={custom.to || undefined} aria-label="From" placeholder="From" className="h-11" onChange={(from) => setCustom({ ...custom, from })} />
          <DatePicker value={custom.to} min={custom.from || undefined} aria-label="To" placeholder="To" className="h-11" onChange={(to) => setCustom({ ...custom, to })} />
        </div>
      ) : null}
    </div>
  )

  if (!numbers) {
    return (
      <div className="flex flex-col gap-4 p-4">
        {controls}
        {!ready ? <EmptyState title="Choose the first and last day" /> : error ? (
          <EmptyState title="Could not load the numbers" body={error.message} onRetry={() => void mutate()} />
        ) : <Loading label="Counting" />}
      </div>
    )
  }

  const now = totals(numbers)
  const before = compare && earlier ? totals(compare) : null
  const bars = toBuckets(numbers.days, numbers)
  const versus = (value: number, earlierValue: number | undefined) =>
    earlierValue === undefined || !earlier ? undefined : change(value, earlierValue)

  return (
    <div className="flex flex-col gap-6 p-4">
      {controls}
      {numbers.countFrom ? null : (
        <p className="-mt-2 text-sm text-muted-foreground">
          Test data may be included.{' '}
          <button type="button" onClick={onOpenSettings} className="py-3 font-semibold text-[var(--accent-ink)] underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Set a Count from date in Settings
          </button>
        </p>
      )}
      <p className="-mb-3 text-sm text-muted-foreground">
        {formatDay(numbers.from)} to {formatDay(numbers.to)}
        {before && earlier ? <span className="block text-xs">+ and - compare with {formatDay(earlier.from)} to {formatDay(earlier.to)}</span> : null}
      </p>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border lg:grid-cols-4">
        <Headline label="New users" value={formatCount(now.newUsers)} note={versus(now.newUsers, before?.newUsers)} />
        <Headline label="Completed" value={formatCount(now.completed)} note={versus(now.completed, before?.completed)} />
        <Headline label="Value done" value={formatPeso(now.value)} note={versus(now.value, before?.value)} />
        <Headline label="Fees earned" value={`${formatCount(now.feesGc)} GC`} note={versus(now.feesGc, before?.feesGc)} />
      </dl>

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminBars key={`work-${numbers.from}-${numbers.to}`} title="Completed work" buckets={bars} series={WORK_SERIES} empty="No finished work yet." />
        <AdminBars key={`users-${numbers.from}-${numbers.to}`} title="New users" buckets={bars} series={USER_SERIES} empty="No new users in this period." />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="flex flex-col gap-2">
          <h2 className="text-base font-bold">More figures</h2>
          <dl className="divide-y divide-border rounded-2xl border border-border bg-card">
            <Row label="Total users" value={formatCount(numbers.totalUsers)} />
            <Row label="People who used it" value={formatCount(numbers.peopleWhoUsedIt)} note={versus(numbers.peopleWhoUsedIt, before ? compare?.peopleWhoUsedIt : undefined)} />
            <Row label="Success rate" value={now.successRate === null ? 'No finished work yet' : `${now.successRate}%`} />
            <Row label="Delivery fees" value={formatPeso(now.deliveryFees)} note={versus(now.deliveryFees, before?.deliveryFees)} />
            <Row label="Money received" value={formatPeso(now.moneyPhp)} note={versus(now.moneyPhp, before?.moneyPhp)} />
            <Row label="Average rating" value={numbers.averageRating === null ? 'No reviews yet' : `${numbers.averageRating.toFixed(1)} of 5`} note={numbers.ratingCount > 0 ? `${formatCount(numbers.ratingCount)} review${numbers.ratingCount === 1 ? '' : 's'}` : undefined} />
            <Row
              label="Partners"
              value={formatCount(numbers.partners.stores + numbers.partners.services + numbers.partners.properties + numbers.partners.riders)}
              note={`Stores ${numbers.partners.stores}, services ${numbers.partners.services}, properties ${numbers.partners.properties}, riders ${numbers.partners.riders}`}
            />
          </dl>
        </section>

        <section className="flex flex-col gap-2">
          <Meaning label="Top barangays"><h2 className="text-base font-bold">Top barangays</h2></Meaning>
          {numbers.areas.length === 0 ? <p className="rounded-2xl bg-muted px-4 py-8 text-center text-sm text-muted-foreground">No areas yet.</p> : (
            <div className="overflow-hidden rounded-2xl border border-border bg-card">
              <table className="w-full table-fixed text-sm tabular-nums">
                <thead className="text-xs text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-2 text-left font-medium">Area</th>
                    <th scope="col" className="w-16 py-2 text-right font-medium">Users</th>
                    <th scope="col" className="w-24 py-2 pr-4 text-right font-medium">Completed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border border-t border-border">
                  {numbers.areas.slice(0, 10).map((area) => (
                    <tr key={`${area.barangay}|${area.city}`}>
                      <th scope="row" className="px-4 py-2.5 text-left font-medium break-words">
                        {area.barangay}{area.city ? <span className="block text-xs font-normal text-muted-foreground">{area.city}</span> : null}
                      </th>
                      <td className="py-2.5 text-right">{formatCount(area.users)}</td>
                      <td className="py-2.5 pr-4 text-right">{formatCount(area.completed)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex flex-1 flex-col gap-1.5">
          <Button className="h-12" onClick={() => window.print()}><Printer aria-hidden="true" />Save as PDF</Button>
          <p className="text-xs text-muted-foreground">Totals only. Safe to share with investors and clients.</p>
        </div>
        <div className="flex flex-1 flex-col gap-1.5">
          <Button variant="outline" className="h-12" disabled={exporting} onClick={() => void downloadExcel()}>
            {exporting ? <Loader2 className="animate-spin" aria-hidden="true" /> : <FileSpreadsheet aria-hidden="true" />}
            {exporting ? 'Making the file…' : 'Download Excel'}
          </Button>
          <p className="text-xs text-muted-foreground">For internal use. Has customer details.</p>
        </div>
      </div>

      <AdminNumbersPrint period={PERIOD_LABELS[period]} numbers={numbers} compare={earlier ? compare ?? null : null} buckets={bars} />
    </div>
  )
}

/** A name with a "?" that opens its written meaning. */
function Meaning({ label, children }: { label: Figure; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <span className="flex items-center justify-between gap-1">
        {children}
        <button
          type="button"
          aria-expanded={open}
          aria-label={`What ${label} means`}
          onClick={() => setOpen((on) => !on)}
          className="-my-2.5 -mr-3 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <CircleHelp className="size-4" aria-hidden="true" />
        </button>
      </span>
      {open ? <span className="block text-xs font-normal text-pretty text-muted-foreground">{MEANINGS[label]}</span> : null}
    </>
  )
}

function Headline({ label, value, note }: { label: Figure; value: string; note?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 bg-card p-4">
      <dt className="text-sm text-muted-foreground"><Meaning label={label}>{label}</Meaning></dt>
      <dd className="text-2xl leading-tight font-bold tracking-tight break-words tabular-nums">{value}</dd>
      {note ? <dd className="text-xs text-pretty text-muted-foreground">{note}</dd> : null}
    </div>
  )
}

function Row({ label, value, note }: { label: Figure; value: string; note?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
      <dt className="min-w-0"><Meaning label={label}>{label}</Meaning></dt>
      <dd className="min-w-0 text-right font-semibold tabular-nums">
        {value}
        {note ? <span className="block text-xs font-normal text-pretty text-muted-foreground">{note}</span> : null}
      </dd>
    </div>
  )
}
