import { Check } from 'lucide-react'
import { ColorCover, colorBackground } from '@/components/gig-media'
import { CARD_COLORS, cardColor } from '@/lib/card-color'
import { t } from '@/lib/t'
import { cn } from '@/lib/utils'
import type { CardColor, JobCategory } from '@/types'

/** Shown while a gig has no photo. `value` null = the category's own color. */
export function CardColorPicker({ title, category, value, onChange, disabled }: {
  title: string
  category: JobCategory
  value: CardColor | null
  onChange: (color: CardColor) => void
  disabled?: boolean
}) {
  const chosen = cardColor(value, category)
  return (
    <fieldset className="space-y-2" disabled={disabled}>
      <legend className="text-sm font-medium">{t('No photo? Pick a color for your gig.')}</legend>
      <p className="text-xs text-muted-foreground">{t('This is how your gig will look.')}</p>
      <ColorCover title={title.trim() || t('e.g. Linis ng bahay, dalawang kwarto')} color={chosen} short className="rounded-2xl" />
      <div className="flex flex-wrap justify-between gap-2 pt-1">
        {CARD_COLORS.map((color) => (
          <button
            key={color.id}
            type="button"
            aria-pressed={color.id === chosen.id}
            aria-label={color.label}
            title={color.label}
            onClick={() => onChange(color.id)}
            className={cn('flex size-9 items-center justify-center rounded-full border border-border outline-none focus-visible:ring-3 focus-visible:ring-ring', color.id === chosen.id && 'ring-2 ring-foreground ring-offset-2 ring-offset-background')}
            style={{ ...colorBackground(color), color: color.ink }}
          >
            {color.id === chosen.id ? <Check className="size-5" strokeWidth={3} aria-hidden="true" /> : null}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
