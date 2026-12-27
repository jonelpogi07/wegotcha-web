import { useEffect, useRef, useState } from 'react'
import { Combobox } from '@base-ui/react/combobox'
import { ChevronDownIcon, XIcon } from 'lucide-react'
import { t } from '@/lib/t'
import { Button } from '@/components/ui/button'
import { findBarangays, findCities, loadPlaces, type Places } from '@/lib/locations'
import { cn } from '@/lib/utils'

type LocationSelectProps = {
  id?: string
  value: string
  onValueChange: (value: string) => void
  includeAll?: boolean
  allLabel?: string
  ariaLabel?: string
  required?: boolean
  disabled?: boolean
  className?: string
}

// Never a city name: those all have ", ".
const ALL = 'ALL'

export function LocationSelect({
  id,
  value,
  onValueChange,
  includeAll = false,
  allLabel = t('All locations'),
  ariaLabel = t('Barangay / City'),
  required = false,
  disabled = false,
  className,
}: LocationSelectProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [city, setCity] = useState('')
  const [places, setPlaces] = useState<Places>()
  const [failed, setFailed] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open || places || failed) return
    loadPlaces().then(setPlaces, () => setFailed(true))
  }, [open, places, failed])

  const [barangay, savedCity] = value.split('|')
  const label = barangay && savedCity
    ? `${barangay}, ${savedCity}`
    : includeAll && value === ''
      ? allLabel
      : t('Choose a place')

  // A saved city that is not in the list starts over at the city step.
  const activeCity = places?.has(city) ? city : ''
  const items = !places
    ? []
    : activeCity
      ? findBarangays(places, activeCity, query)
      : includeAll && !query.trim()
        ? [ALL]
        : findCities(places, query)

  const message = failed
    ? t("Couldn't load the places. Check your connection.")
    : !places
      ? t('Loading…')
      : !activeCity && !query.trim()
        ? t('Type your city or town.')
        : items.length === 0
          ? activeCity ? t('No barangay found.') : t('No city or town found.')
          : ''

  function changeCity(next: string) {
    setCity(next)
    setQuery('')
    if (listRef.current) listRef.current.scrollTop = 0
    inputRef.current?.focus()
  }

  return (
    <Combobox.Root<string>
      items={items}
      filter={null}
      autoHighlight
      value={null}
      disabled={disabled}
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) return
        setQuery('')
        setCity(barangay && savedCity ? savedCity : '')
        setFailed(false)
      }}
      inputValue={query}
      onInputValueChange={setQuery}
      onValueChange={(next, details) => {
        // A closed trigger also picks by typed letters; only a suggestion seen on screen may save.
        if (next === null || !open) return
        if (activeCity) onValueChange(`${next}|${activeCity}`)
        else if (next === ALL) onValueChange('')
        else {
          details.cancel()
          changeCity(next)
        }
      }}
    >
      <Combobox.Trigger
        id={id}
        aria-label={ariaLabel}
        aria-required={required || undefined}
        className={cn(
          'flex h-11 w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-input bg-card px-3 py-2 text-sm whitespace-nowrap transition-colors outline-none select-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 aria-expanded:border-primary/60 aria-expanded:ring-2 aria-expanded:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
      >
        <span className="min-w-0 truncate text-left">{label}</span>
        <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner positionMethod="fixed" side="bottom" align="start" sideOffset={4} collisionPadding={8} className="isolate z-[60]">
          <Combobox.Popup
            aria-label={ariaLabel}
            className="flex max-h-(--available-height) w-(--anchor-width) max-w-(--available-width) min-w-64 flex-col overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-lg outline-none"
          >
            {activeCity ? (
              <div className="flex items-center justify-between gap-2 border-b border-border pl-3">
                <span className="min-w-0 truncate text-sm font-semibold">{activeCity}</span>
                <Button type="button" variant="ghost" className="size-11 shrink-0 p-0" aria-label={t('Change city')} onClick={() => changeCity('')}>
                  <XIcon className="size-4" aria-hidden="true" />
                </Button>
              </div>
            ) : null}
            <Combobox.Input
              ref={inputRef}
              aria-label={ariaLabel}
              autoComplete="off"
              placeholder={activeCity ? t('Search a barangay') : t('Search your city or town')}
              // Enter picks a suggestion; it must never submit the form around the picker.
              onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault() }}
              className="h-11 w-full shrink-0 border-b border-border bg-transparent px-3 text-base outline-none sm:text-sm"
            />
            <Combobox.Status>
              {message ? (
                <div className="flex flex-col items-start gap-2 px-3 py-2 text-sm text-muted-foreground">
                  {message}
                  {failed ? (
                    <Button type="button" variant="outline" size="sm" onClick={() => { setFailed(false); inputRef.current?.focus() }}>
                      {t('Try again')}
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </Combobox.Status>
            {/* Without an Empty part, Escape on an empty list also closes the dialog around the picker. */}
            <Combobox.Empty />
            <Combobox.List ref={listRef} className="max-h-60 min-h-0 overflow-y-auto overscroll-contain p-1 empty:p-0">
              {(item: string) => (
                <Combobox.Item
                  key={item}
                  value={item}
                  className="flex min-h-9 cursor-default items-center rounded-xl px-2.5 py-2 text-sm break-words outline-hidden select-none data-[highlighted]:bg-primary-soft data-[highlighted]:text-[var(--accent-ink)]"
                >
                  {item === ALL ? allLabel : item}
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  )
}
