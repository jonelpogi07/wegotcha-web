import { Check } from 'lucide-react'
import { ColorCover, lookBackground } from '@/components/gig-media'
import { CARD_COLORS, CARD_DESIGNS, cardColor, cardDesign, type CardLook } from '@/lib/card-color'
import { t } from '@/lib/t'
import { cn } from '@/lib/utils'
import type { JobCategory } from '@/types'

/** Shown while a gig has no photo. Nothing picked = the paper design in the category's own color. */
export function CardColorPicker({ title, category, value, onChange, disabled }: {
  title: string
  category: JobCategory
  value: CardLook
  onChange: (look: CardLook) => void
  disabled?: boolean
}) {
  const chosen = cardColor(value.color, category)
  const design = cardDesign(value.design)
  return (
    <fieldset className="space-y-2" disabled={disabled}>
      <legend className="text-sm font-medium">{t('No photo? Pick a design and color for your gig.')}</legend>
      <p className="text-xs text-muted-foreground">{t('This is how your gig will look.')}</p>
      <ColorCover title={title.trim() || t('e.g. Linis ng bahay, dalawang kwarto')} color={chosen} design={design} short className="rounded-2xl" />
      <div className="grid grid-cols-4 gap-2 pt-1">
        {CARD_DESIGNS.map((d) => (
          <button
            key={d.id}
            type="button"
            aria-pressed={d.id === design}
            onClick={() => onChange({ ...value, design: d.id })}
            className="group flex flex-col gap-1 text-xs font-medium text-muted-foreground outline-none aria-pressed:font-bold aria-pressed:text-foreground"
          >
            <span
              className="aspect-[16/10] w-full rounded-lg border border-border ring-offset-2 ring-offset-background group-focus-visible:ring-3 group-focus-visible:ring-ring group-aria-pressed:ring-2 group-aria-pressed:ring-foreground"
              style={lookBackground(chosen, d.id)}
            />
            {d.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap justify-between gap-1 pt-1">
        {CARD_COLORS.map((color) => (
          <button
            key={color.id}
            type="button"
            aria-pressed={color.id === chosen.id}
            aria-label={color.label}
            title={color.label}
            onClick={() => onChange({ ...value, color: color.id })}
            className={cn('flex size-9 items-center justify-center rounded-full border border-border outline-none focus-visible:ring-3 focus-visible:ring-ring', color.id === chosen.id && 'ring-2 ring-foreground ring-offset-2 ring-offset-background')}
            style={{ backgroundColor: color.base, color: color.ink }}
          >
            {color.id === chosen.id ? <Check className="size-5" strokeWidth={3} aria-hidden="true" /> : null}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
