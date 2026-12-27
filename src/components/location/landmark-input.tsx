import { t } from '@/lib/t'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

/** A labelled landmark box; optional ones say so in the label. */
export function LandmarkInput({
  id,
  label,
  value,
  onChange,
  required = false,
  disabled,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  required?: boolean
  disabled?: boolean
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3">
      <Label htmlFor={id}>{required ? label : t('{0} (optional)', label)}</Label>
      <p id={`${id}-help`} className="text-xs text-muted-foreground">{t('Maps can be outdated. A landmark helps people find the exact place.')}</p>
      <Input
        id={id}
        aria-describedby={`${id}-help`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={255}
        placeholder={t('e.g. Tapat ng sari-sari store, green gate')}
        className="h-11 bg-card"
        required={required}
        disabled={disabled}
      />
    </div>
  )
}
