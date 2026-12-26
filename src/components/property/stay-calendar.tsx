import { t } from '@/lib/t'
import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatNights, formatPeso, formatStayDates } from '@/lib/format'
import { MAX_ADVANCE_DAYS, addDays, dayState, monthDays, nightsBetween, pickDay, rangeIsFree, shiftMonth, type StayPick } from '@/lib/stay-calendar'
import { cn } from '@/lib/utils'
import type { RoomTypeDTO } from '@/types'

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const utcFormat = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' })
const monthName = utcFormat({ month: 'long', year: 'numeric' })
const fullDay = utcFormat({ dateStyle: 'full' })

/** One room's month: booked nights are crossed out; tap check-in, then check-out. */
export function StayCalendar({ rooms, room, onRoom, checkIn, checkOut, today, onChange }: {
  rooms: RoomTypeDTO[]
  room: RoomTypeDTO
  onRoom: (id: number) => void
  checkIn: string
  checkOut: string
  today: string
  onChange: (pick: StayPick) => void
}) {
  const [month, setMonth] = useState((checkIn || today).slice(0, 7))
  const booked = new Set(room.bookedNights ?? [])
  const state = { checkIn, checkOut, booked, today }
  const days = monthDays(month)
  const clash = Boolean(checkIn && checkOut) && !rangeIsFree(checkIn, checkOut, booked)

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-3">
      {rooms.length > 1 ? (
        <div role="group" aria-label={t('Room')} className="flex flex-wrap gap-2">
          {rooms.map((r) => (
            <button key={r.id} type="button" aria-pressed={r.id === room.id} onClick={() => onRoom(r.id)}
              className={cn('min-h-11 max-w-full truncate rounded-full border px-4 text-sm font-semibold', r.id === room.id ? 'border-foreground bg-foreground text-background' : 'border-border bg-card text-foreground')}>
              {r.name}
            </button>
          ))}
        </div>
      ) : null}

      <div className="flex items-center justify-between">
        <Button type="button" variant="ghost" size="icon" className="size-11" aria-label={t('Previous month')} disabled={month <= today.slice(0, 7)} onClick={() => setMonth(shiftMonth(month, -1))}>
          <ChevronLeft aria-hidden="true" />
        </Button>
        <h3 aria-live="polite" className="text-base font-bold">{monthName.format(new Date(`${month}-01T00:00:00Z`))}</h3>
        <Button type="button" variant="ghost" size="icon" className="size-11" aria-label={t('Next month')} disabled={month >= addDays(today, MAX_ADVANCE_DAYS).slice(0, 7)} onClick={() => setMonth(shiftMonth(month, 1))}>
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center">
        {WEEKDAYS.map((d) => <span key={d} aria-hidden="true" className="text-xs font-semibold text-muted-foreground">{d}</span>)}
        {days.map((day, i) => {
          if (!day) return <span key={i} />
          const look = dayState(day, state)
          const end = look !== 'booked' && (day === checkIn || day === checkOut)
          const inside = look !== 'booked' && Boolean(checkOut) && day > checkIn && day < checkOut
          const name = [fullDay.format(new Date(`${day}T00:00:00Z`)), look === 'booked' ? 'booked' : '', day === checkIn ? 'check-in' : '', day === checkOut ? 'check-out' : ''].filter(Boolean).join(', ')
          return (
            <button key={day} type="button" aria-label={name} aria-pressed={end || inside} disabled={look !== 'free'}
              onClick={() => { const pick = pickDay(day, state); if (pick) onChange(pick) }}
              className={cn('h-11 rounded-xl text-sm tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring',
                look === 'free' && 'font-semibold text-foreground hover:bg-secondary',
                look === 'off' && 'text-muted-foreground opacity-40',
                inside && 'rounded-none bg-[var(--accent-soft)] text-[var(--accent-ink)]',
                end && 'bg-primary font-bold text-primary-foreground hover:bg-primary',
                look === 'booked' && 'rounded-xl bg-secondary font-normal text-muted-foreground line-through')}>
              {Number(day.slice(8))}
            </button>
          )
        })}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><span aria-hidden="true" className="rounded bg-secondary px-1.5 py-0.5 line-through">12</span>{t('Booked')}</span>
        {checkIn ? <button type="button" onClick={() => onChange({ checkIn: '', checkOut: '' })} className="min-h-11 px-2 font-semibold text-foreground underline">{t('Clear dates')}</button> : null}
      </div>

      {clash ? (
        <p role="alert" className="text-sm font-semibold text-destructive">{room.name}{' '}{t('is booked on some of those dates. Pick other dates')}{rooms.length > 1 ? ' ' + t('or another room') : ''}.</p>
      ) : (
        <p aria-live="polite" className="text-sm font-semibold">
          {!checkIn ? t('Tap your check-in day.') : !checkOut ? t('Now tap your check-out day.')
            : `${formatStayDates(checkIn, checkOut)} · ${formatNights(checkIn, checkOut)} · ${formatPeso(room.pricePerNight * nightsBetween(checkIn, checkOut))}`}
        </p>
      )}
    </div>
  )
}
