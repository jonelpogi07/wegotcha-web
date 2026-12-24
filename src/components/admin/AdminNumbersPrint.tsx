import { createPortal } from 'react-dom'
import { BrandLogo } from '@/components/brand-logo'
import { change, formatCount, formatDay, MEANINGS, publicAreas, totals, type Bucket } from '@/lib/admin-numbers'
import { manilaDateKey } from '@/lib/date-time'
import { formatPeso } from '@/lib/format'
import type { AdminNumbersDTO } from '@/types'
import { AdminBars, USER_SERIES, WORK_SERIES } from './admin-bars'

type PrintProps = {
  period: string
  numbers: AdminNumbersDTO
  compare: AdminNumbersDTO | null
  buckets: Bucket[]
}

/** The PDF for investors and clients. Totals only: it is given no names, so none can appear. */
export function AdminNumbersPrint({ period, numbers, compare, buckets }: PrintProps) {
  const now = totals(numbers)
  const before = compare && totals(compare)
  const versus = (key: 'newUsers' | 'completed' | 'value' | 'feesGc') =>
    before ? change(now[key], before[key]) : null
  const areas = publicAreas(numbers.areas)
  const { partners } = numbers

  return createPortal(
    <div className="admin-print text-sm">
      <header className="flex items-start justify-between gap-6 border-b border-border pb-4">
        <div>
          <BrandLogo />
          <h1 className="mt-3 text-2xl font-bold">wegotcha in numbers</h1>
          <p className="mt-1">{period}: {formatDay(numbers.from)} to {formatDay(numbers.to)}</p>
          {compare ? <p className="text-xs text-muted-foreground">+ and - compare with {formatDay(compare.from)} to {formatDay(compare.to)}</p> : null}
        </div>
        <p className="text-right text-xs text-muted-foreground">
          Prepared on {formatDay(manilaDateKey(new Date())!)}
          {numbers.countFrom ? <><br />Counted from {formatDay(numbers.countFrom)}</> : null}
        </p>
      </header>

      <section className="mt-5 grid grid-cols-4 gap-4">
        {([
          ['New users', formatCount(now.newUsers), versus('newUsers')],
          ['Completed', formatCount(now.completed), versus('completed')],
          ['Value done', formatPeso(now.value), versus('value')],
          ['Fees earned', `${formatCount(now.feesGc)} GC`, versus('feesGc')],
        ] as const).map(([label, value, note]) => (
          <div key={label}>
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-xl font-bold tabular-nums">{value}</p>
            {note ? <p className="text-xs text-muted-foreground">{note}</p> : null}
          </div>
        ))}
      </section>

      <div className="mt-5 grid grid-cols-2 gap-6">
        <AdminBars forPrint title="Completed work" buckets={buckets} series={WORK_SERIES} empty="No finished work yet." />
        <AdminBars forPrint title="New users" buckets={buckets} series={USER_SERIES} empty="No new users yet." />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-6">
        <PrintRows title="More figures" rows={[
          ['Total users', formatCount(numbers.totalUsers)],
          ['People who used it', formatCount(numbers.peopleWhoUsedIt)],
          ['Success rate', now.successRate === null ? 'No finished work yet' : `${now.successRate}%`],
          ['Delivery fees', formatPeso(now.deliveryFees)],
          ['Money received', formatPeso(now.moneyPhp)],
          ['Average rating', numbers.averageRating === null ? 'No reviews yet' : `${numbers.averageRating.toFixed(1)} of 5 (${formatCount(numbers.ratingCount)} reviews)`],
        ]} />
        <PrintRows title="Partners today" rows={[
          ['Stores', formatCount(partners.stores)],
          ['Services', formatCount(partners.services)],
          ['Properties', formatCount(partners.properties)],
          ['Riders', formatCount(partners.riders)],
        ]} />
      </div>

      {areas.length > 0 ? (
        <section className="mt-5">
          <h2 className="text-base font-bold">Top barangays</h2>
          <table className="mt-1 w-full tabular-nums">
            <thead className="text-xs text-muted-foreground">
              <tr><th className="py-1 text-left font-medium">Area</th><th className="py-1 text-right font-medium">Users</th><th className="py-1 text-right font-medium">Completed</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {areas.map((area) => (
                <tr key={`${area.barangay}|${area.city}`}>
                  <td className="py-1">{[area.barangay, area.city].filter(Boolean).join(', ')}</td>
                  <td className="py-1 text-right">{formatCount(area.users)}</td>
                  <td className="py-1 text-right">{formatCount(area.completed)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      <section className="mt-6">
        <h2 className="text-base font-bold">What each number means</h2>
        <dl className="mt-1 grid grid-cols-[9rem_1fr] gap-x-3 gap-y-1 text-xs">
          {Object.entries(MEANINGS).map(([label, meaning]) => (
            <div key={label} className="contents"><dt className="font-semibold">{label}</dt><dd>{meaning}</dd></div>
          ))}
        </dl>
      </section>
    </div>,
    document.body,
  )
}

function PrintRows({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <section>
      <h2 className="text-base font-bold">{title}</h2>
      <dl className="mt-1 divide-y divide-border">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3 py-1"><dt>{label}</dt><dd className="font-semibold tabular-nums">{value}</dd></div>
        ))}
      </dl>
    </section>
  )
}
