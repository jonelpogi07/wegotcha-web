import { Check } from 'lucide-react'
import type { ServicePackageDTO } from '@/types'
import { Photo } from '@/components/photo-pager'
import { formatPeso } from '@/lib/format'
import { cn } from '@/lib/utils'

export function PackagePicker({
  packages,
  selected,
  onToggle,
}: {
  packages: ServicePackageDTO[]
  selected: number[]
  onToggle: (packageId: number) => void
}) {
  return (
    <ul className="flex flex-col gap-3">
      {packages.map((item) => {
        const active = selected.includes(item.id)
        return (
          <li key={item.id}>
            <button
              type="button"
              aria-pressed={active}
              onClick={() => onToggle(item.id)}
              className={cn(
                'relative block w-full overflow-hidden rounded-2xl border-2 bg-card text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50',
                active ? 'border-primary bg-primary/5' : 'border-border',
              )}
            >
              {item.image ? <span className="block aspect-[16/11] w-full bg-secondary"><Photo src={item.image} alt="" width={1080} /></span> : null}
              <span className="block p-3.5">
                <span className={cn('flex items-start justify-between gap-2 text-base', !item.image && 'pr-9')}>
                  <span className="min-w-0 font-bold break-words">{item.name}</span>
                  <span className="shrink-0 font-extrabold">{formatPeso(item.rate)}</span>
                </span>
                {item.description ? <span className="mt-1 block text-sm text-muted-foreground">{item.description}</span> : null}
                {item.estimatedDuration ? <span className="mt-1 block text-xs text-muted-foreground">{item.estimatedDuration}</span> : null}
              </span>
              <span className={cn(
                'absolute top-3 right-3 flex size-7 items-center justify-center rounded-full border-2',
                active ? 'border-primary bg-primary text-primary-foreground' : item.image ? 'border-white bg-black/45' : 'border-border',
              )}>
                {active ? <Check className="size-4" aria-hidden="true" /> : null}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
