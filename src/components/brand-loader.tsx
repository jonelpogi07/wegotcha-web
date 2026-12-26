import still from '@/assets/loader-still.svg?inline'
import loader from '@/assets/loader.svg?inline'
import { cn } from '@/lib/utils'

/** Page and section loader: the logo's W, with its three heads appearing one by one. Buttons keep the small Loader2. */
export function BrandLoader({ className, label = '' }: { className?: string; label?: string }) {
  return (
    <picture className="contents">
      <source media="(prefers-reduced-motion: reduce)" srcSet={still} />
      <img src={loader} alt={label} width={56} height={35} className={cn('shrink-0', className)} />
    </picture>
  )
}
