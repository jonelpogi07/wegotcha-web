import { t } from '@/lib/t'
import { useAuth } from '@/lib/auth'
import { useId, useState } from 'react'
import { Camera, Loader2, MessageCircle, Pencil, Plus, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { RoomBlocksSheet } from '@/components/property/room-blocks-sheet'
import { staffPath } from '@/lib/staff'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { LocationSelect } from '@/components/ui/location-select'
import { LocationPinPicker } from '@/components/location/location-pin-picker'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { ToggleSwitch } from '@/components/ui/toggle-switch'
import { GcashStatus } from '@/components/gcash-account'
import { DOWNPAYMENT_PERCENTS } from '@/lib/stay-downpayment'
import { IdCheckNote } from '@/components/id-check-note'
import { PageHeader } from '@/components/layout/app-shell'
import { useMyProperties, useMyStays, useRefreshAll } from '@/hooks/use-api'
import { GigCoinBadge } from '@/components/GigCoinBadge'
import { defaultLocationKey } from '@/lib/locations'
import { api } from '@/services/api'
import { uploadPropertyImage } from '@/lib/upload'
import { PhotoLightbox, type LightboxItem } from '@/components/photo-lightbox'
import { PROPERTY_TYPE_LABELS, PROPERTY_TYPES, STAY_STATUS_LABELS, formatPeso } from '@/lib/format'
import { useDocumentTitle } from '@/hooks/use-document-title'
import type { Pin, PropertyDTO, PropertyType, RoomTypeDTO, RoomTypeRequest } from '@/types'
import { BrandLoader } from '@/components/brand-loader'

export function PropertyDashboardPage() {
  const { data: properties, isLoading, error } = useMyProperties()
  const refreshAll = useRefreshAll()
  const [editing, setEditing] = useState<PropertyDTO | null | undefined>(undefined)
  useDocumentTitle(t('Property Dashboard'))

  async function remove(property: PropertyDTO) {
    if (!window.confirm(t('Delete "{0}"? Upcoming bookings block this.', property.name))) return
    try {
      await api.properties.remove(property.id)
      await refreshAll()
      toast.success(t('Property removed'))
    } catch (e) {
      toast.error(t('Could not remove the property'), { description: e instanceof Error ? e.message : t('Please try again.') })
    }
  }

  if (isLoading) return <div className="flex flex-1 items-center justify-center" role="status"><BrandLoader /></div>

  const list = properties ?? []

  return (
    <>
      <PageHeader
        title={t('Property Dashboard')}
        action={
          <>
            <GigCoinBadge />
            <Button size="sm" className="ml-2 font-bold" onClick={() => setEditing(null)}>
              <Plus aria-hidden="true" />{t('Add')}
            </Button>
          </>
        }
      />
      <main className="flex-1 space-y-4 px-4 py-4">
        <IdCheckNote />
        {error ? <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error.message}</p> : null}

        {editing !== undefined ? (
          <PropertyEditor
            key={editing?.id ?? 'new'}
            property={editing ?? undefined}
            onDone={async () => { setEditing(undefined); await refreshAll() }}
            onCancel={() => setEditing(undefined)}
          />
        ) : list.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
            {t('List your first apartment, hotel or resort so guests can book a stay.')}
          </p>
        ) : (
          <>
          <UpcomingBookings />
          <ul className="space-y-3">
            {list.map((property) => (
              <li key={property.id} className="space-y-3 rounded-2xl border border-border bg-card p-4">
                <div className="flex items-start gap-3">
                  {property.thumbnailImage ? <img src={property.thumbnailImage} alt="" className="size-16 rounded-xl object-cover" /> : <div className="size-16 rounded-xl bg-secondary" />}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[9px] font-bold uppercase text-[var(--accent-ink)]">{PROPERTY_TYPE_LABELS[property.type]}</span>
                      {property.isVerified ? (
                        <span className="rounded-full bg-success-soft px-2 py-0.5 text-[9px] font-bold uppercase text-success-ink">{t('Verified')}</span>
                      ) : (
                        <span className="rounded-full bg-warning-soft px-2 py-0.5 text-[9px] font-bold uppercase text-warning-ink">{t('Pending verification')}</span>
                      )}
                    </div>
                    <p className="mt-1 truncate font-extrabold">{property.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{[property.barangay, property.city].filter(Boolean).join(', ')}</p>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Button size="icon-sm" variant="outline" aria-label={t('Edit {0}', property.name)} onClick={() => setEditing(property)}><Pencil aria-hidden="true" /></Button>
                    <Button size="icon-sm" variant="outline" aria-label={t('Delete {0}', property.name)} onClick={() => void remove(property)}><Trash2 aria-hidden="true" /></Button>
                  </div>
                </div>
                <Link to={staffPath('PROPERTY', property.id)} className="block text-sm font-semibold text-[var(--accent-ink)]">{t('Staff')}</Link>
                <RoomsSection property={property} onChange={refreshAll} />
              </li>
            ))}
          </ul>
          </>
        )}
      </main>
    </>
  )
}

/** Compact read-only list of the owner's pending / confirmed / checked-in stays; actions live in Explore > Properties > Guests. */
function UpcomingBookings() {
  const { data } = useMyStays({ role: 'owner' })
  const stays = (data ?? [])
    .filter((s) => s.status === 'PENDING' || s.status === 'AWAITING_PAYMENT' || s.status === 'CONFIRMED' || s.status === 'CHECKED_IN')
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn))
  return (
    <section aria-label={t('Upcoming bookings')} className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">{t('Upcoming bookings ({0})', stays.length)}</h2>
        <Link to="/explore?tab=properties&pill=incoming" className="text-xs font-semibold text-[var(--accent-ink)] underline">{t('Manage stays')}</Link>
      </div>
      {stays.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-4 py-4 text-center text-sm text-muted-foreground">{t('No upcoming bookings.')}</p>
      ) : (
        <ul className="space-y-2">
          {stays.map((stay) => (
            <li key={stay.id} className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-card p-3">
              <div className="min-w-0 text-xs">
                <p className="truncate text-sm font-bold">{stay.guest.fullName} · {stay.property.name}</p>
                <p className="text-muted-foreground">{t('{0} × {1} · {2} to {3}', stay.roomType.name, stay.quantity, stay.checkIn, stay.checkOut)}</p>
                <span className="mt-1 inline-block rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--accent-ink)]">{STAY_STATUS_LABELS[stay.status]}</span>
              </div>
              {stay.threadId != null ? (
                <Link to={`/messages/${stay.threadId}`} aria-label={t('Chat with {0}', stay.guest.fullName)} className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border">
                  <MessageCircle className="size-4" aria-hidden="true" />
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function RoomsSection({ property, onChange }: { property: PropertyDTO; onChange: () => Promise<unknown> }) {
  const [editingRoom, setEditingRoom] = useState<RoomTypeDTO | null | undefined>(undefined)
  const [blocksFor, setBlocksFor] = useState<RoomTypeDTO | null>(null)

  async function saveRoom(request: RoomTypeRequest) {
    if (!editingRoom) await api.properties.addRoom(property.id, request)
    else await api.properties.updateRoom(property.id, editingRoom.id, request)
    await onChange()
    setEditingRoom(undefined)
    toast.success(editingRoom ? t('Room updated') : t('Room added'))
  }

  async function removeRoom(room: RoomTypeDTO) {
    if (!window.confirm(t('Delete "{0}"? Upcoming bookings block this.', room.name))) return
    try {
      await api.properties.removeRoom(property.id, room.id)
      await onChange()
      toast.success(t('Room removed'))
    } catch (e) {
      toast.error(t('Could not remove the room'), { description: e instanceof Error ? e.message : t('Please try again.') })
    }
  }

  return (
    <div className="space-y-2 border-t border-border pt-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-extrabold">{t('Room types')}</h3>
        {editingRoom === undefined ? (
          <Button size="sm" variant="outline" onClick={() => setEditingRoom(null)}><Plus aria-hidden="true" />{t('Add room')}</Button>
        ) : null}
      </div>
      {editingRoom !== undefined ? (
        <RoomEditor
          key={editingRoom?.id ?? 'new'}
          room={editingRoom ?? undefined}
          onSave={saveRoom}
          onCancel={() => setEditingRoom(undefined)}
        />
      ) : null}
      {property.rooms.length === 0 ? (
        <p className="text-xs text-muted-foreground">{t('Add a room type so guests can book.')}</p>
      ) : (
        <ul className="space-y-2">
          {property.rooms.map((room) => (
            <li key={room.id} className="rounded-xl border border-border p-2.5">
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{room.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatPeso(room.pricePerNight)}{' '}{t('/ night ·')}{' '}{room.unitCount}{' '}{t('unit')}{room.unitCount === 1 ? '' : 's'}{' '}{t('· max')}{' '}{room.maxGuests}{' '}{t('guests ·')}{' '}{room.isActive ? t('Active') : t('Inactive')}
                  </p>
                </div>
                <Button size="icon-sm" variant="outline" aria-label={t('Edit {0}', room.name)} onClick={() => setEditingRoom(room)}><Pencil aria-hidden="true" /></Button>
                <Button size="icon-sm" variant="outline" aria-label={t('Delete {0}', room.name)} onClick={() => void removeRoom(room)}><Trash2 aria-hidden="true" /></Button>
              </div>
              <Button size="sm" variant="ghost" className="mt-1 h-8 px-2 text-xs" onClick={() => setBlocksFor(room)}>
                {t('Block dates')}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {blocksFor ? (
        <RoomBlocksSheet propertyId={property.id} room={blocksFor} onClose={() => setBlocksFor(null)} />
      ) : null}
    </div>
  )
}

const MAX_PHOTOS = 20

/** Uploads on pick and lists the photos with a remove button each. The first photo is the cover. */
function PhotoField({ label, photos, onChange }: { label: string; photos: string[]; onChange: (photos: string[]) => void }) {
  const inputId = useId()
  const [uploading, setUploading] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)

  async function pick(files: FileList | null) {
    const picked = Array.from(files ?? []).slice(0, MAX_PHOTOS - photos.length)
    if (picked.length === 0) return
    setUploading(true)
    const added: string[] = []
    try {
      for (const file of picked) added.push(await uploadPropertyImage(file))
    } catch (e) {
      toast.error(t('Could not upload the photo'), { description: e instanceof Error ? e.message : t('Please try again.') })
    } finally {
      if (added.length) onChange([...photos, ...added])
      setUploading(false)
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={inputId}>{label}</Label>
      {photos.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {photos.map((url, index) => (
            <li key={url} className="relative">
              <button type="button" aria-label={t('View {0} {1}', label, index + 1)} onClick={() => setLightboxIndex(index)}
                className="block cursor-zoom-in rounded-xl">
                <img src={url} alt="" className="size-20 rounded-xl object-cover" />
              </button>
              <button type="button" aria-label={t('Remove photo {0}', index + 1)}
                onClick={() => onChange(photos.filter((u) => u !== url))}
                className="absolute -top-1.5 -right-1.5 flex size-6 items-center justify-center rounded-full bg-foreground text-background">
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <input id={inputId} type="file" accept="image/*" multiple className="hidden"
        onChange={(e) => { void pick(e.target.files); e.target.value = '' }} />
      <Button type="button" variant="outline" disabled={uploading || photos.length >= MAX_PHOTOS}
        onClick={() => document.getElementById(inputId)?.click()}>
        {uploading ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Camera aria-hidden="true" />}
        {uploading ? t('Uploading…') : t('Add photos')}
      </Button>
      <PhotoLightbox
        immersive
        items={photos.map<LightboxItem>((src, i) => ({ src, name: `${label} ${i + 1}`, isImage: true }))}
        index={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onIndexChange={setLightboxIndex}
      />
    </div>
  )
}

function PropertyEditor({
  property,
  onDone,
  onCancel,
}: {
  property?: PropertyDTO
  onDone: () => Promise<void>
  onCancel: () => void
}) {
  const { user } = useAuth()
  const [name, setName] = useState(property?.name ?? '')
  const [type, setType] = useState<PropertyType>(property?.type ?? 'APARTMENT')
  const [description, setDescription] = useState(property?.description ?? '')
  const [photos, setPhotos] = useState<string[]>(() => {
    const existing = property?.photos ?? []
    return property?.thumbnailImage && !existing.includes(property.thumbnailImage) ? [property.thumbnailImage, ...existing] : existing
  })
  const [locationKey, setLocationKey] = useState(() => property?.barangay && property.city ? `${property.barangay}|${property.city}` : defaultLocationKey(user))
  const [pin, setPin] = useState<Pin | null>(property?.lat != null && property?.lng != null ? { lat: property.lat, lng: property.lng } : null)
  const [checkInTime, setCheckInTime] = useState(property?.checkInTime?.slice(0, 5) ?? '14:00')
  const [checkOutTime, setCheckOutTime] = useState(property?.checkOutTime?.slice(0, 5) ?? '12:00')
  const [isActive, setIsActive] = useState(property?.isActive ?? true)
  const [downpaymentPercent, setDownpaymentPercent] = useState<number>(property?.downpaymentPercent ?? 0)
  const [saving, setSaving] = useState(false)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!locationKey) {
      toast.error(t('Choose a place first.'))
      return
    }
    const [barangay, city] = locationKey.split('|')
    setSaving(true)
    try {
      const request = {
        name: name.trim(),
        type,
        description: description.trim() || null,
        thumbnailImage: photos[0] ?? null,
        photos,
        barangay,
        city,
        checkInTime: checkInTime || null,
        checkOutTime: checkOutTime || null,
        downpaymentPercent,
        ...(pin ? { lat: pin.lat, lng: pin.lng } : {}),
      }
      if (property) await api.properties.update(property.id, { ...request, isActive })
      else await api.properties.create(request)
      toast.success(property ? t('Property updated') : t('Property created. An admin will verify it.'))
      await onDone()
    } catch (e) {
      toast.error(t('Could not save the property'), { description: e instanceof Error ? e.message : t('Please review your details and try again.') })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <h2 className="text-lg font-extrabold">{property ? t('Edit property') : t('List a property')}</h2>
      <div className="flex flex-col gap-1.5"><Label htmlFor="property-name">{t('Name')}</Label><Input id="property-name" value={name} onChange={(e) => setName(e.target.value)} required /></div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="property-type">{t('Type')}</Label>
        <Select value={type} onValueChange={(value) => setType(value as PropertyType)}>
          <SelectTrigger id="property-type" aria-label={t('Type')} className="h-11 w-full rounded-xl bg-background"><SelectValue>{PROPERTY_TYPE_LABELS[type]}</SelectValue></SelectTrigger>
          <SelectContent>
            {PROPERTY_TYPES.map((item) => <SelectItem key={item} value={item}>{PROPERTY_TYPE_LABELS[item]}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1.5"><Label htmlFor="property-description">{t('Description')}</Label><Textarea id="property-description" value={description} onChange={(e) => setDescription(e.target.value)} rows={4} /></div>
      <PhotoField label={t('Photos (first is the cover)')} photos={photos} onChange={setPhotos} />
      <div className="flex flex-col gap-1.5"><Label htmlFor="property-location">{t('Barangay / City')}</Label><LocationSelect id="property-location" value={locationKey} onValueChange={setLocationKey} required /></div>
      <LocationPinPicker label={t('Property pin')} value={pin} onChange={setPin} height={200} />
      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-1.5"><Label htmlFor="property-check-in">{t('Check-in time')}</Label><Input id="property-check-in" type="time" value={checkInTime} onChange={(e) => setCheckInTime(e.target.value)} /></div>
        <div className="flex flex-col gap-1.5"><Label htmlFor="property-check-out">{t('Check-out time')}</Label><Input id="property-check-out" type="time" value={checkOutTime} onChange={(e) => setCheckOutTime(e.target.value)} /></div>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">{t('Downpayment to hold the dates')}</legend>
        <div className="grid grid-cols-4 gap-2">
          {DOWNPAYMENT_PERCENTS.map((percent) => (
            <button
              key={percent}
              type="button"
              aria-pressed={downpaymentPercent === percent}
              onClick={() => setDownpaymentPercent(percent)}
              className={`h-11 rounded-xl border text-sm font-semibold ${downpaymentPercent === percent ? 'border-foreground bg-foreground text-background' : 'border-border bg-card text-muted-foreground'}`}
            >
              {percent === 0 ? t('None') : `${percent}%`}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          {downpaymentPercent === 0
            ? t('Guests pay everything at the property.')
            : t('After you accept a request, the guest has 24 hours to send this to your GCash. You return all of it if you cancel, or if the guest cancels 3 or more days before check-in.')}
        </p>
        {downpaymentPercent > 0 ? <GcashStatus need={t('Guests send the downpayment to it. Add it before you save.')} /> : null}
      </fieldset>
      {property ? (
        <div className="flex items-center justify-between gap-3 text-sm font-semibold">
          <span id="property-active-label">{t('Accepting bookings')}</span>
          <ToggleSwitch aria-labelledby="property-active-label" checked={isActive} onChange={setIsActive} />
        </div>
      ) : null}
      <div className="flex gap-2">
        <Button type="button" variant="outline" className="flex-1" onClick={onCancel}>{t('Cancel')}</Button>
        <Button type="submit" className="flex-1" disabled={saving}>{saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}{t('Save')}</Button>
      </div>
    </form>
  )
}

function RoomEditor({ room, onSave, onCancel }: { room?: RoomTypeDTO; onSave: (request: RoomTypeRequest) => Promise<void>; onCancel: () => void }) {
  const [name, setName] = useState(room?.name ?? '')
  const [description, setDescription] = useState(room?.description ?? '')
  const [price, setPrice] = useState(String(room?.pricePerNight ?? ''))
  const [maxGuests, setMaxGuests] = useState(String(room?.maxGuests ?? 2))
  const [unitCount, setUnitCount] = useState(String(room?.unitCount ?? 1))
  const [photos, setPhotos] = useState<string[]>(room?.photos ?? [])
  const [isActive, setIsActive] = useState(room?.isActive ?? true)
  const [saving, setSaving] = useState(false)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    try {
      await onSave({
        name: name.trim(),
        description: description.trim() || null,
        photos,
        pricePerNight: Number(price),
        maxGuests: Number(maxGuests),
        unitCount: Number(unitCount),
        isActive,
      })
    } catch (e) {
      toast.error(t('Could not save the room'), { description: e instanceof Error ? e.message : t('Please try again.') })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2.5 rounded-xl border border-border bg-card p-3">
      <h4 className="font-bold">{room ? t('Edit room') : t('Add room')}</h4>
      <div className="flex flex-col gap-1.5"><Label htmlFor="room-name">{t('Room name')}</Label><Input id="room-name" value={name} onChange={(e) => setName(e.target.value)} required /></div>
      <div className="flex flex-col gap-1.5"><Label htmlFor="room-description">{t('Description')}</Label><Textarea id="room-description" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} /></div>
      <div className="grid grid-cols-3 gap-2">
        <div className="flex flex-col gap-1.5"><Label htmlFor="room-price">{t('₱ / night')}</Label><Input id="room-price" type="number" min={1} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required /></div>
        <div className="flex flex-col gap-1.5"><Label htmlFor="room-guests">{t('Max guests')}</Label><Input id="room-guests" type="number" min={1} value={maxGuests} onChange={(e) => setMaxGuests(e.target.value)} required /></div>
        <div className="flex flex-col gap-1.5"><Label htmlFor="room-units">{t('Units')}</Label><Input id="room-units" type="number" min={1} value={unitCount} onChange={(e) => setUnitCount(e.target.value)} required /></div>
      </div>
      <PhotoField label={t('Room photos')} photos={photos} onChange={setPhotos} />
      <div className="flex items-center justify-between gap-3 text-sm">
        <span id="room-active-label">{t('Active')}</span>
        <ToggleSwitch aria-labelledby="room-active-label" checked={isActive} onChange={setIsActive} />
      </div>
      <div className="flex gap-2">
        <Button type="button" variant="outline" className="flex-1" onClick={onCancel}>{t('Cancel')}</Button>
        <Button type="submit" className="flex-1" disabled={saving}>{saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}{t('Save')}</Button>
      </div>
    </form>
  )
}
