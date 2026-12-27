import { t } from '@/lib/t'
import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, useMap, useMapEvents } from 'react-leaflet'
import { MapTiles } from '@/components/location/map-tiles'
import 'leaflet/dist/leaflet.css'
import { Crosshair, Loader2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { PinPlaceCard, PinSearch } from '@/components/location/pin-place'
import { accuracyNote } from '@/lib/venue'
import type { Pin } from '@/types'

const PHILIPPINES: L.LatLngBoundsLiteral = [[4.5, 116.9], [21.2, 126.7]]

const pinSvg = (fill: string) =>
  '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
  `<path d="M12 22s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12Z" style="fill:${fill}" stroke="#fff" stroke-width="2"/>` +
  '<circle cx="12" cy="10" r="2.6" fill="#fff"/></svg>'

const makeIcon = (fill: string) =>
  L.divIcon({ className: 'kanto-pin', html: pinSvg(fill), iconSize: [30, 30], iconAnchor: [15, 30] })

export const pinIcon = makeIcon('var(--primary)')
export const dropoffPinIcon = makeIcon('var(--destructive)')

export function ClickToPin({ onChange }: { onChange: (pin: Pin) => void }) {
  const map = useMapEvents({
    click(event) {
      // Too far out to tap an exact spot: zoom in there instead.
      if (map.getZoom() < 13) {
        map.setView(event.latlng, Math.min(map.getZoom() + 4, 15))
        return
      }
      onChange({ lat: event.latlng.lat, lng: event.latlng.lng })
    },
  })
  return null
}

export function RecenterOnValue({ value }: { value: Pin | null }) {
  const map = useMap()
  const last = useRef<{ lat: number; lng: number } | null>(null)
  useEffect(() => {
    if (!value) return
    if (last.current && last.current.lat === value.lat && last.current.lng === value.lng) return
    last.current = { lat: value.lat, lng: value.lng }
    map.setView([value.lat, value.lng], Math.max(map.getZoom(), 15))
  }, [map, value])
  return null
}

/** Device geolocation with the picker's shared error copy. */
export function useLocate(onLocate: (lat: number, lng: number) => void) {
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState<string | null>(null)

  function locate() {
    setLocationError(null)
    if (!navigator.geolocation) {
      setLocationError(t('Location is not available on this device — drag the pin instead.'))
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false)
        setLocationError(accuracyNote(position.coords.accuracy))
        onLocate(position.coords.latitude, position.coords.longitude)
      },
      (error) => {
        setLocating(false)
        setLocationError(
          error.code === error.PERMISSION_DENIED
            ? t('Location permission denied — drag the pin to set it instead.')
            : t('Could not get your location — drag the pin instead.'),
        )
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 },
    )
  }

  return { locate, locating, locationError }
}

interface LocationPinPickerProps {
  value: Pin | null
  onChange: (pin: Pin) => void
  label?: string
  showLabelInput?: boolean
  height?: number
}

/**
 * Pin picker. The device's location comes first because the free map is outdated;
 * searching, tapping the map or dragging the marker come second. Works without geolocation permission — the pin stays draggable.
 */
export function LocationPinPicker({
  value,
  onChange,
  label,
  showLabelInput = false,
  height = 220,
}: LocationPinPickerProps) {
  const { locate: useCurrentLocation, locating, locationError } = useLocate((lat, lng) =>
    onChange({ lat, lng, label: value?.label ?? null }),
  )

  return (
    <div className="flex flex-col gap-2">
      {label ? <Label>{label}</Label> : null}
      {/* isolate keeps Leaflet's z-indexed panes under dropdowns/popovers */}
      <Button type="button" className="h-11 w-full font-bold" onClick={useCurrentLocation} disabled={locating}>
        {locating ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Crosshair aria-hidden="true" />}
        {t("I'm here now, use my location")}
      </Button>
      {locationError ? (
        <p role="status" className="text-xs text-muted-foreground">
          {locationError}
        </p>
      ) : null}
      <p className="text-xs text-muted-foreground">{t('Not there now? Search, or tap the map.')}</p>
      <PinSearch onPick={onChange} />
      <div className="kanto-map isolate relative overflow-hidden rounded-2xl border border-border bg-secondary shadow-card" style={{ height }}>
        <MapContainer
          {...(value ? { center: [value.lat, value.lng], zoom: 15 } : { bounds: PHILIPPINES })}
          scrollWheelZoom={false}
          style={{ height: '100%', width: '100%' }}
        >
          <MapTiles />
          <ClickToPin onChange={(pin) => onChange({ ...pin, label: value?.label ?? null })} />
          {value ? (
            <Marker
              position={[value.lat, value.lng]}
              icon={pinIcon}
              draggable
              eventHandlers={{
                dragend(event) {
                  const { lat, lng } = (event.target as L.Marker).getLatLng()
                  onChange({ lat, lng, label: value.label ?? null })
                },
              }}
            />
          ) : null}
          <RecenterOnValue value={value} />
        </MapContainer>
      </div>
      <PinPlaceCard value={value} />
      <p className="text-[11px] text-muted-foreground">{value ? t('Pin set. Tap the map to move it') : t('Tap your area until the map is close, then tap the exact spot')}</p>
      {showLabelInput ? (
        <Input
          value={value?.label ?? ''}
          maxLength={255}
          placeholder={t('Landmark or short label (e.g. public market)')}
          aria-label={t('Pin label')}
          onChange={(event) => {
            if (!value) return
            onChange({ ...value, label: event.target.value })
          }}
          disabled={!value}
        />
      ) : null}
    </div>
  )
}
