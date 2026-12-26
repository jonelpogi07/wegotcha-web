import { cn } from '@/lib/utils'

const SIZES = {
  sm: { mark: 'size-8', text: 'text-sm' },
  md: { mark: 'size-10', text: 'text-xl' },
} as const

export function BrandLogo({ size = 'md', className }: { size?: keyof typeof SIZES; className?: string }) {
  const s = SIZES[size]
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <img src="/favicon.svg" alt="" className={cn('shrink-0', s.mark)} />
      <span className={cn('font-extrabold tracking-tight', s.text)}>
        we<span className="text-[var(--accent-ink)]">gotcha</span>
      </span>
    </span>
  )
}