import { t } from '@/lib/t'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const pad = (n: number) => String(n).padStart(2, '0')
const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? t('AM') : t('PM')}`

/** A time of day ("HH:MM") as an hour and a minute choice. */
export function TimePicker({ id, label, value, onChange, disabled }: { id: string; label: string; value: string; onChange: (value: string) => void; disabled?: boolean }) {
  const [hour, minute] = (value || '12:00').split(':')
  return (
    <div className="grid grid-cols-2 gap-1.5">
      <Select value={hour} onValueChange={(next) => next !== null && onChange(`${next}:${minute}`)} disabled={disabled}>
        <SelectTrigger id={id} aria-label={`${label}, ${t('Hour')}`} className="px-2"><SelectValue>{hourLabel(Number(hour))}</SelectValue></SelectTrigger>
        <SelectContent>
          {Array.from({ length: 24 }, (_, h) => <SelectItem key={h} value={pad(h)}>{hourLabel(h)}</SelectItem>)}
        </SelectContent>
      </Select>
      <Select value={minute} onValueChange={(next) => next !== null && onChange(`${hour}:${next}`)} disabled={disabled}>
        <SelectTrigger aria-label={`${label}, ${t('Minute')}`} className="px-2"><SelectValue>{minute}</SelectValue></SelectTrigger>
        <SelectContent>
          {Array.from({ length: 60 }, (_, m) => <SelectItem key={m} value={pad(m)}>{pad(m)}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  )
}
