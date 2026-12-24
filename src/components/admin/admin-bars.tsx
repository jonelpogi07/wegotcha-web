import { useState } from 'react'
import { axisTop, formatCount, type Bucket } from '@/lib/admin-numbers'
import { cn } from '@/lib/utils'

type Series = { key: 'gigs' | 'services' | 'orders' | 'stays' | 'newUsers'; label: string; color: string }

export const WORK_SERIES: Series[] = [
  { key: 'gigs', label: 'Gigs', color: 'var(--chart-gigs)' },
  { key: 'services', label: 'Services', color: 'var(--chart-services)' },
  { key: 'orders', label: 'Orders', color: 'var(--chart-orders)' },
  { key: 'stays', label: 'Stays', color: 'var(--chart-stays)' },
]
export const USER_SERIES: Series[] = [{ key: 'newUsers', label: 'New users', color: 'var(--chart-users)' }]

/** Stacked bars over time. `forPrint` leaves out the parts that need a finger or a mouse. */
export function AdminBars({ title, buckets, series, empty, forPrint = false }: {
  title: string
  buckets: Bucket[]
  series: Series[]
  empty: string
  forPrint?: boolean
}) {
  const [asTable, setAsTable] = useState(false)
  const [picked, setPicked] = useState<number | null>(null)
  const sum = (bucket: Bucket) => series.reduce((total, s) => total + bucket[s.key], 0)
  const total = buckets.reduce((n, bucket) => n + sum(bucket), 0)
  const top = axisTop(Math.max(0, ...buckets.map(sum)))
  const every = Math.max(1, Math.ceil(buckets.length / 5))
  const shown = picked === null ? undefined : buckets[picked]

  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h2 className="text-base font-bold">{title}</h2>
        {!forPrint && total > 0 ? (
          <button
            type="button"
            onClick={() => setAsTable((on) => !on)}
            className="min-h-11 shrink-0 rounded-lg px-2 text-sm font-semibold text-[var(--accent-ink)] underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {asTable ? 'Show as chart' : 'Show as table'}
          </button>
        ) : null}
      </div>

      {total === 0 ? (
        <p className="rounded-2xl bg-muted px-4 py-8 text-center text-sm text-muted-foreground">{empty}</p>
      ) : asTable ? (
        <div className="max-h-80 overflow-y-auto rounded-2xl border border-border">
          <table className="w-full text-xs tabular-nums">
            <thead className="sticky top-0 bg-card text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2 text-left font-semibold">When</th>
                {series.map((s) => <th key={s.key} scope="col" className="px-1.5 py-2 text-right font-semibold">{s.label}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {buckets.map((bucket) => (
                <tr key={bucket.from}>
                  <th scope="row" className="px-3 py-2 text-left font-medium">{bucket.title}</th>
                  {series.map((s) => <td key={s.key} className="px-1.5 py-2 text-right last:pr-3">{formatCount(bucket[s.key])}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          {series.length > 1 ? (
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
              {series.map((s) => (
                <li key={s.key} className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-sm" style={{ background: s.color }} aria-hidden="true" />
                  {s.label} <span className="font-semibold tabular-nums">{formatCount(buckets.reduce((n, b) => n + b[s.key], 0))}</span>
                </li>
              ))}
            </ul>
          ) : null}
          {forPrint ? null : (
            <p className="min-h-4 text-xs text-muted-foreground" aria-hidden="true">
              {shown
                ? `${shown.title}: ${series.length === 1 ? formatCount(sum(shown)) : series.filter((s) => shown[s.key] > 0).map((s) => `${s.label} ${formatCount(shown[s.key])}`).join(', ') || 'none'}`
                : 'Tap a bar to see its numbers.'}
            </p>
          )}
          <div role="img" aria-label={`${title}: ${formatCount(total)} in total.`} className="flex gap-2 pb-6 text-xs text-muted-foreground">
            <div className="flex h-40 shrink-0 flex-col justify-between text-right leading-none tabular-nums">
              {[top, top / 2, 0].map((tick) => <span key={tick} className="-my-1.5">{formatCount(tick)}</span>)}
            </div>
            <div className="relative h-40 min-w-0 flex-1" onPointerLeave={(event) => { if (event.pointerType === 'mouse') setPicked(null) }}>
              {[0, 50, 100].map((y) => <span key={y} className="absolute inset-x-0 border-t border-border" style={{ top: `${y}%` }} />)}
              <div className="absolute inset-0 flex">
                {buckets.map((bucket, index) => (
                  <div
                    key={bucket.from}
                    onPointerEnter={() => setPicked(index)}
                    onPointerDown={() => setPicked(index)}
                    className={cn('relative flex h-full min-w-0 flex-1 flex-col-reverse items-center gap-0.5 px-px', picked === index && 'bg-muted-foreground/10')}
                  >
                    {series.filter((s) => bucket[s.key] > 0).map((s) => (
                      <span
                        key={s.key}
                        className="w-full max-w-6 shrink rounded-t-[1px] last:rounded-t"
                        style={{ height: `${(bucket[s.key] / top) * 100}%`, minHeight: 2, background: s.color }}
                      />
                    ))}
                    {index % every === 0 ? <span className="absolute top-full left-1/2 mt-2 -translate-x-1/2 whitespace-nowrap">{bucket.label}</span> : null}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
