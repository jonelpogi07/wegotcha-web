import { t } from '@/lib/t'
import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { DatePicker } from '@/components/ui/date-picker'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { api } from '@/services/api'
import type { RoomBlockDTO, RoomTypeDTO } from '@/types'
import { done } from '@/lib/done'
import { BusyButton, FadeRow } from '@/components/done'

export function RoomBlocksSheet({ propertyId, room, onClose }: { propertyId: number; room: RoomTypeDTO; onClose: () => void }) {
  const [blocks, setBlocks] = useState<RoomBlockDTO[] | null>(null)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [units, setUnits] = useState('1')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  // Load once on open; a failure shows an error instead of retrying.
  useEffect(() => {
    let cancelled = false
    api.properties.blocks(propertyId, room.id)
      .then((result) => { if (!cancelled) setBlocks(result) })
      .catch((e: unknown) => { if (!cancelled) setLoadError(e instanceof Error ? e.message : t('Please try again.')) })
    return () => { cancelled = true }
  }, [propertyId, room.id])

  async function add() {
    if (!startDate || !endDate || endDate <= startDate) {
      toast.error(t('Pick a check-out date after the check-in date'))
      return
    }
    const unitCount = Number(units)
    if (!Number.isInteger(unitCount) || unitCount < 1) {
      toast.error(t('Units must be a whole number of at least 1'))
      return
    }
    setBusy(true)
    try {
      await api.properties.addBlock(propertyId, room.id, { startDate, endDate, units: unitCount, note: note.trim() || null })
      await done(t('Dates blocked'))
      setStartDate('')
      setEndDate('')
      setNote('')
      setBlocks(await api.properties.blocks(propertyId, room.id))
    } catch (e) {
      toast.error(t('Could not block those dates'), { description: e instanceof Error ? e.message : t('Please try again.') })
    } finally {
      setBusy(false)
    }
  }

  async function removeBlock(block: RoomBlockDTO) {
    setBusy(true)
    try {
      await api.properties.removeBlock(propertyId, room.id, block.id)
      await done(t('Dates are open again'), { gone: true, row: `block-${block.id}` })
      setBlocks(await api.properties.blocks(propertyId, room.id))
    } catch (e) {
      toast.error(t('Could not remove the block'), { description: e instanceof Error ? e.message : t('Please try again.') })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-2 rounded-xl border border-border bg-secondary/40 p-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-bold">{t('Blocked dates · {0}', room.name)}</h4>
        <Button size="sm" variant="ghost" onClick={onClose}>{t('Close')}</Button>
      </div>
      <p className="text-xs text-muted-foreground">{t('Guests see these dates as booked. Add walk-in and Facebook bookings here too.')}</p>
      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-1"><Label htmlFor="block-start">{t('From')}</Label><DatePicker id="block-start" aria-label={t('Block from date')} value={startDate} onChange={setStartDate} /></div>
        <div className="flex flex-col gap-1"><Label htmlFor="block-end">{t('Free again on')}</Label><DatePicker id="block-end" aria-label={t('Free again on date')} value={endDate} min={startDate || undefined} onChange={setEndDate} /></div>
        <div className="flex flex-col gap-1"><Label htmlFor="block-units">{t('Units')}</Label><Input id="block-units" type="number" min={1} value={units} onChange={(e) => setUnits(e.target.value)} /></div>
        <div className="flex flex-col gap-1"><Label htmlFor="block-note">{t('Note')}</Label><Input id="block-note" value={note} onChange={(e) => setNote(e.target.value)} /></div>
      </div>
      <BusyButton size="sm" busy={busy} onClick={() => void add()}>{t('Block dates')}</BusyButton>
      {loadError ? (
        <p role="alert" className="text-xs text-destructive">{t('Could not load blocked dates: {0}', loadError)}</p>
      ) : blocks === null ? (
        <p className="text-xs text-muted-foreground">{t('Loading…')}</p>
      ) : blocks.length === 0 ? (
        <p className="text-xs text-muted-foreground">{t('No blocked dates.')}</p>
      ) : (
        <ul className="space-y-1">
          {blocks.map((block) => (
            <FadeRow key={block.id} id={`block-${block.id}`} className="flex items-center justify-between gap-2 text-xs">
              <span>{t('{0} to {1} · {2} unit{3}{4}', block.startDate, block.endDate, block.units, block.units === 1 ? '' : 's', block.note ? ` · ${block.note}` : '')}</span>
              <Button size="icon-sm" variant="destructive" aria-label={t('Remove block')} disabled={busy} onClick={() => void removeBlock(block)}><Trash2 aria-hidden="true" /></Button>
            </FadeRow>
          ))}
        </ul>
      )}
    </div>
  )
}
