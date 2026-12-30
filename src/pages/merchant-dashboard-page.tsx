import { t } from '@/lib/t'
import { useAuth } from '@/lib/auth'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowDown, ArrowUp, Camera, ChevronRight, Circle, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { staffPath } from '@/lib/staff'
import { confirmDelete } from '@/components/confirm-host'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { TimePicker } from '@/components/ui/time-picker'
import { LocationSelect } from '@/components/ui/location-select'
import { LocationPinPicker } from '@/components/location/location-pin-picker'
import { StepperInput } from '@/components/ui/stepper-input'
import { ToggleSwitch } from '@/components/ui/toggle-switch'
import { GcashStatus, hasGcash } from '@/components/gcash-account'
import { IdCheckNote } from '@/components/id-check-note'
import { PageHeader } from '@/components/layout/app-shell'
import { useMyMerchant } from '@/hooks/use-api'
import { GigCoinBadge } from '@/components/GigCoinBadge'
import { MERCHANT_CATEGORIES, MERCHANT_CATEGORY_LABELS } from '@/lib/format'
import { defaultLocationKey } from '@/lib/locations'
import { storeNeeds, type StoreNeed } from '@/lib/store-setup'
import { api } from '@/services/api'
import { uploadMerchantImage, uploadMerchantProductImage } from '@/lib/upload'
import type { MerchantCategory, MerchantProductDTO, MerchantProductRequest, Pin } from '@/types'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useSWRConfig } from 'swr'
import { BrandLoader } from '@/components/brand-loader'
import { celebrate, done, say } from '@/lib/done'
import { BusyIcon, FadeRow } from '@/components/done'

const NEED_LABELS: Record<StoreNeed, string> = {
  category: t('Pick what you sell'),
  pin: t('Put your store on the map'),
  gcash: t('Add your GCash account'),
  products: t('Add your first product'),
  save: t('Save to keep what you added'),
}

export function MerchantDashboardPage() {
  const { user } = useAuth()
  const { data: merchant, isLoading, error } = useMyMerchant()
  const { mutate } = useSWRConfig()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = (searchParams.get('tab') as 'storefront' | 'products') ?? 'storefront'
  const setTab = (newTab: 'storefront' | 'products') => {
    setSearchParams({ tab: newTab }, { replace: true })
  }
  const [saving, setSaving] = useState(false)
  const [name, setName] = useState('')
  const [tagline, setTagline] = useState('')
  const [bannerImage, setBannerImage] = useState('')
  const [categories, setCategories] = useState<MerchantCategory[]>(['FOOD'])
  const [locationKey, setLocationKey] = useState(() => defaultLocationKey(user))
  const [storePin, setStorePin] = useState<Pin | null>(null)
  const [isOpen, setIsOpen] = useState(true)
  const [prepTimeMin, setPrepTimeMin] = useState('15')
  const [prepTimeMax, setPrepTimeMax] = useState('20')
  const [openTime, setOpenTime] = useState('08:00')
  const [closeTime, setCloseTime] = useState('21:00')
  const [open24Hours, setOpen24Hours] = useState(false)
  const [bannerFile, setBannerFile] = useState<File | null>(null)
  const [bannerPreview, setBannerPreview] = useState('')
  const bannerInput = useRef<HTMLInputElement>(null)
  const [editingProductId, setEditingProductId] = useState<number | null>(null)
  const [isAdding, setIsAdding] = useState(false)
  const [moveBusy, setMoveBusy] = useState<Record<number, boolean>>({})
  const [pendingStock, setPendingStock] = useState<Record<number, boolean>>({})
  const [stockRequestId, setStockRequestId] = useState<Record<number, number>>({})
  useDocumentTitle(t('Merchant Dashboard'))

  useEffect(() => {
    if (!merchant) return
    setName(merchant.name)
    setTagline(merchant.tagline ?? '')
    setBannerImage(merchant.bannerImage ?? '')
    setCategories(merchant.categories.length > 0 ? merchant.categories : ['FOOD'])
    setLocationKey(`${merchant.barangay}|${merchant.city}`)
    setStorePin(merchant.lat != null && merchant.lng != null ? { lat: merchant.lat, lng: merchant.lng, label: null } : null)
    setIsOpen(merchant.isOpen)
    setPrepTimeMin(String(merchant.prepTimeMin ?? 15))
    setPrepTimeMax(String(merchant.prepTimeMax ?? 30))
    setOpenTime(merchant.openTime ?? '08:00')
    setCloseTime(merchant.closeTime ?? '21:00')
    setOpen24Hours(Boolean(merchant.open24Hours))
  }, [merchant])

  useEffect(() => {
    if (!bannerFile) {
      setBannerPreview('')
      return
    }
    const url = URL.createObjectURL(bannerFile)
    setBannerPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [bannerFile])

  async function saveStorefront(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (categories.length === 0) {
      toast.error(t('Please select at least one category'))
      return
    }
    if (!locationKey) {
      toast.error(t('Choose a place first.'))
      return
    }
    const [barangay, city] = locationKey.split('|')
    setSaving(true)
    try {
      const image = bannerFile ? await uploadMerchantImage(bannerFile) : bannerImage || null
      const request = {
        name: name.trim(),
        tagline: tagline.trim() || null,
        bannerImage: image,
        categories,
        barangay,
        city,
        isOpen,
        prepTimeMin: Number(prepTimeMin),
        prepTimeMax: Number(prepTimeMax),
        openTime,
        closeTime,
        open24Hours,
        lat: storePin?.lat ?? null,
        lng: storePin?.lng ?? null,
      }
      if (merchant) {
        await api.merchants.update(merchant.id, request)
        await done(t('Store updated'))
      } else {
        await api.merchants.create(request)
        await celebrate(t('Your store is created!'), { description: t('An admin will verify it. Next, add your products.'), action: { label: t('Add products'), onPress: () => setTab('products') } })
      }
      setBannerImage(image ?? '')
      setBannerFile(null)
      if (bannerInput.current) bannerInput.current.value = ''
      await mutate('/merchants/me')
    } catch (saveError) {
      toast.error(t('Could not save storefront'), {
        description: saveError instanceof Error ? saveError.message : t('Please review your details and try again.'),
      })
    } finally {
      setSaving(false)
    }
  }

  async function removeStorefront() {
    if (!merchant || !await confirmDelete(t('Delete your merchant profile and all products?'))) return
    try {
      await api.merchants.remove(merchant.id)
      await done(t('Store deleted'), { gone: true })
      await mutate('/merchants/me')
      setTab('storefront')
    } catch (deleteError) {
      toast.error(t('Could not delete storefront'), {
        description: deleteError instanceof Error ? deleteError.message : t('Please try again.'),
      })
    }
  }

  async function saveProduct(request: MerchantProductRequest) {
    if (!merchant) return
    if (editingProductId) await api.merchants.updateProduct(merchant.id, editingProductId, request)
    else await api.merchants.addProduct(merchant.id, request)
    await done(editingProductId ? t('Product updated') : t('Product added'))
    void mutate('/merchants/me')
  }

  async function toggleStock(product: MerchantProductDTO) {
    if (!merchant) return
    const productId = product.id
    // Use the latest server-confirmed state as the base
    const currentConfirmedStock = product.inStock
    // The new desired state is the opposite of what the user sees (which may be optimistic)
    const effectiveCurrent = pendingStock[productId] ?? currentConfirmedStock
    const newStock = !effectiveCurrent

    // Increment request counter for this product (tracks in-flight requests)
    const nextRequestId = (stockRequestId[productId] ?? 0) + 1
    setStockRequestId(prev => ({ ...prev, [productId]: nextRequestId }))

    // Optimistic update: immediately update local state
    setPendingStock(prev => ({ ...prev, [productId]: newStock }))

    try {
      await api.merchants.setProductStock(merchant.id, productId, newStock)
      say(newStock ? t('Back in stock') : t('Marked out of stock'))
      // Only reconcile if this is still the latest request for this product
      const latestId = stockRequestId[productId] ?? 0
      if (nextRequestId === latestId) {
        await mutate('/merchants/me')
      }
    } catch (stockError) {
      // Rollback only if this is still the latest request
      const latestId = stockRequestId[productId] ?? 0
      if (nextRequestId === latestId) {
        setPendingStock(prev => ({ ...prev, [productId]: currentConfirmedStock }))
        toast.error(t('Could not update stock'), {
          description: stockError instanceof Error ? stockError.message : t('Please try again.'),
        })
      }
    }
    // No finally block clearing state - request counter handles race conditions
  }

  async function deleteProduct(product: MerchantProductDTO) {
    if (!merchant || !await confirmDelete(t('Delete "{0}"?', product.name))) return
    try {
      await api.merchants.removeProduct(merchant.id, product.id)
      await done(t('Product deleted'), { gone: true, row: `product-${product.id}` })
      await mutate('/merchants/me')
    } catch (deleteError) {
      toast.error(t('Could not delete product'), {
        description: deleteError instanceof Error ? deleteError.message : t('Please try again.'),
      })
    }
  }

  async function moveProduct(product: MerchantProductDTO, direction: -1 | 1) {
    if (!merchant) return
    const products = [...merchant.products].sort((a, b) => a.sortOrder - b.sortOrder)
    const index = products.findIndex((item) => item.id === product.id)
    const target = index + direction
    if (target < 0 || target >= products.length) return
    ;[products[index], products[target]] = [products[target], products[index]]
    setMoveBusy(prev => ({ ...prev, [product.id]: true }))
    try {
      await Promise.all([index, target].map((position) => {
        const item = products[position]
        return api.merchants.updateProduct(merchant.id, item.id, {
          name: item.name,
          description: item.description,
          image: item.image,
          price: item.price,
          inStock: item.inStock,
          sortOrder: position,
        })
      }))
      await mutate('/merchants/me')
    } catch (moveError) {
      toast.error(t('Could not reorder products'), {
        description: moveError instanceof Error ? moveError.message : t('Please try again.'),
      })
    } finally {
      setMoveBusy(prev => ({ ...prev, [product.id]: false }))
    }
  }

  const needs = merchant
    ? storeNeeds(
        { category: merchant.categories.length > 0, pin: merchant.lat != null && merchant.lng != null, gcash: hasGcash(user), products: merchant.products.length > 0 },
        { category: categories.length > 0, pin: storePin !== null },
      )
    : []
  function goTo(need: StoreNeed) {
    if (need === 'products') return setTab('products')
    document.getElementById(`store-need-${need}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  if (isLoading) return <div className="flex flex-1 items-center justify-center" role="status"><BrandLoader /></div>

  return (
    <>
      <PageHeader
        title={t('Merchant Dashboard')}
        action={
          <>
            <GigCoinBadge />
            {merchant ? (
              <>
                <Link to="/merchant-orders" className="text-xs font-semibold text-[var(--accent-ink)] ml-2">
                  {t('Orders')}
                </Link>
                <Link to={staffPath('MERCHANT', merchant.id)} className="text-xs font-semibold text-[var(--accent-ink)] ml-2">
                  {t('Staff')}
                </Link>
                <Link to={`/merchants/${merchant.id}`} className="text-xs font-semibold text-[var(--accent-ink)] ml-2">
                  {t('View store')}
                </Link>
              </>
            ) : null}
          </>
        }
      />
      <main className="flex-1 space-y-4 px-4 py-4">
        {merchant ? null : <IdCheckNote />}
        {error ? <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error.message}</p> : null}
        {merchant && merchant.isVerified && !merchant.isActive ? (
          <p role="status" className="rounded-xl border border-warning-border bg-warning-soft p-3 text-sm font-semibold text-warning-ink">
            {t('An admin turned this store off, so customers cannot see it.')}
          </p>
        ) : null}
        {merchant && !merchant.isVerified ? (
          <p role="status" className="rounded-xl border border-border bg-secondary p-3 text-sm font-semibold">{t('Pending verification. An admin will check your store.')}</p>
        ) : null}
        <div className="grid grid-cols-2 rounded-full bg-muted p-1" role="tablist" aria-label={t('Merchant dashboard')}>
          <button type="button" role="tab" aria-selected={tab === 'storefront'} onClick={() => setTab('storefront')} className={`rounded-full py-2 text-xs font-bold ${tab === 'storefront' ? 'bg-background shadow' : 'text-muted-foreground'}`}>{t('Storefront')}</button>
          <button type="button" role="tab" aria-selected={tab === 'products'} disabled={!merchant} onClick={() => setTab('products')} className={`rounded-full py-2 text-xs font-bold ${tab === 'products' ? 'bg-background shadow' : 'text-muted-foreground'}`}>{t('Products')}</button>
        </div>

        {tab === 'storefront' ? (
          <form onSubmit={saveStorefront} className="space-y-4 rounded-2xl border border-border bg-card p-4">
            <h2 className="text-lg font-extrabold">{merchant ? t('Storefront details') : t('Create your merchant profile')}</h2>
            {needs.length ? (
              <section aria-labelledby="store-needs" className="rounded-xl border border-warning-border bg-warning-soft px-3 py-2 text-warning-ink">
                <h3 id="store-needs" className="py-1 text-sm font-extrabold">{t('Do these so customers can order')}</h3>
                <ul>
                  {needs.map((need) => (
                    <li key={need}>
                      <button type="button" onClick={() => goTo(need)} className="flex min-h-11 w-full items-center gap-2 text-left text-sm font-semibold">
                        <Circle className="size-4 shrink-0" aria-hidden="true" />
                        <span className="flex-1">{NEED_LABELS[need]}</span>
                        <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="merchant-name">{t('Store name')}</Label>
              <Input id="merchant-name" value={name} onChange={(event) => setName(event.target.value)} required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="merchant-tagline">{t('Tagline')}</Label>
              <Input id="merchant-tagline" value={tagline} onChange={(event) => setTagline(event.target.value)} placeholder={t('What makes your store special?')} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>{t('Store banner')}</Label>
              {bannerPreview || bannerImage ? <img src={bannerPreview || bannerImage} alt={t('Store banner preview')} className="h-36 w-full rounded-xl object-cover" /> : null}
              <input ref={bannerInput} type="file" accept="image/*" className="hidden" onChange={(event) => setBannerFile(event.target.files?.[0] ?? null)} />
              <Button type="button" variant="outline" onClick={() => bannerInput.current?.click()}><Camera aria-hidden="true" />{t('Choose image')}</Button>
            </div>
            <div id="store-need-category" className="flex flex-col gap-1.5">
              <Label id="merchant-categories-label" htmlFor="merchant-categories">{t('Categories')}</Label>
              <p id="merchant-categories-hint" className="text-xs text-muted-foreground">{t('Select all that apply')}</p>
              <div 
                id="merchant-categories" 
                className="flex flex-wrap gap-2 min-h-[44px] p-2 rounded-xl border border-border bg-background"
                role="group" 
                aria-labelledby="merchant-categories-label merchant-categories-hint"
                aria-describedby="merchant-categories-hint"
              >
                {MERCHANT_CATEGORIES.map((item) => {
                  const isSelected = categories.includes(item)
                  return (
                    <div
                      key={item}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2 text-sm"
                    >
                      <span>{MERCHANT_CATEGORY_LABELS[item]}</span>
                      <ToggleSwitch
                        aria-label={MERCHANT_CATEGORY_LABELS[item]}
                        checked={isSelected}
                        onChange={(checked) => {
                          if (checked) {
                            setCategories([...categories, item])
                          } else if (categories.length > 1) {
                            setCategories(categories.filter((category) => category !== item))
                          } else {
                            toast.error(t('At least one category is required'))
                          }
                        }}
                      />
                    </div>
                  )
                })}
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="merchant-location">{t('Barangay / City')}</Label>
              <LocationSelect id="merchant-location" value={locationKey} onValueChange={setLocationKey} required />
            </div>
            <div id="store-need-pin" className="flex flex-col gap-1.5">
              <LocationPinPicker
                label={storePin ? t('Store location') : `${t('Store location')} · ${t('Required')}`}
                value={storePin}
                onChange={setStorePin}
                height={200}
              />
              {merchant && storePin && merchant.lat == null ? <p className="text-sm font-semibold text-warning-ink">{t('This pin is not saved yet. Tap Save storefront below.')}</p> : null}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <StepperInput
                id="merchant-prep-min"
                label={t('Prep min')}
                value={prepTimeMin}
                onChange={(v) => {
                  const num = parseInt(v) || 0
                  setPrepTimeMin(String(num))
                  // Ensure prepMax >= prepMin
                  if (num > parseInt(prepTimeMax)) {
                    setPrepTimeMax(String(num))
                  }
                }}
                min={0}
                max={1440}
                step={5}
                required
              />
              <StepperInput
                id="merchant-prep-max"
                label={t('Prep max')}
                value={prepTimeMax}
                onChange={(v) => {
                  const num = parseInt(v) || 0
                  setPrepTimeMax(String(num))
                  // Ensure prepMin <= prepMax
                  if (num < parseInt(prepTimeMin)) {
                    setPrepTimeMin(String(num))
                  }
                }}
                min={0}
                max={1440}
                step={5}
                required
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 cursor-pointer" onClick={() => setOpen24Hours(!open24Hours)}>
                <span className="text-sm font-semibold">{t('Open 24 hours')}</span>
                <ToggleSwitch
                  aria-label={t('Open 24 hours')}
                  checked={open24Hours}
                  onChange={setOpen24Hours}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="merchant-open-time">{t('Opens at')}</Label>
                <TimePicker id="merchant-open-time" label={t('Opens at')} value={openTime} onChange={setOpenTime} disabled={open24Hours} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="merchant-close-time">{t('Closes at')}</Label>
                <TimePicker id="merchant-close-time" label={t('Closes at')} value={closeTime} onChange={setCloseTime} disabled={open24Hours} />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {open24Hours
                ? t('Customers can order any time. The switch below pauses the store at any time.')
                : t('Customers can order between these times. The switch below pauses the store at any time.')}
            </p>

            <div id="store-need-gcash"><GcashStatus need={t('Customers cannot order until you add it. They pay you there.')} /></div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 cursor-pointer" onClick={() => setIsOpen(!isOpen)}>
                <span className="text-sm font-semibold">{t('Store is open')}</span>
                <ToggleSwitch
                  aria-label={t('Store is open')}
                  checked={isOpen}
                  onChange={setIsOpen}
                />
              </div>
            </div>
            <Button id="store-need-save" className="w-full font-bold" type="submit" disabled={saving}>
              {saving ? <BusyIcon /> : null}
              {merchant ? t('Save storefront') : t('Create storefront')}
            </Button>
            {merchant ? <Button type="button" variant="destructive" className="w-full" onClick={removeStorefront}><Trash2 aria-hidden="true" />{t('Delete storefront')}</Button> : null}
          </form>
        ) : merchant ? (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">{t('Products')}</h2>
              <Button size="sm" onClick={() => { setIsAdding(true); setEditingProductId(null); }}><Plus aria-hidden="true" />{t('Add product')}</Button>
            </div>
            {isAdding && (
              <InlineProductForm
                product={undefined}
                onSave={async (request) => { await saveProduct(request); setIsAdding(false); }}
                onCancel={() => setIsAdding(false)}
              />
            )}
            {merchant.products.length === 0 && !isAdding ? <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">{t('Add products to make your store discoverable.')}</p> : (
              <ul className="space-y-2">
                {[...merchant.products].sort((a, b) => a.sortOrder - b.sortOrder).map((product, index, list) => {
                  const isMoveBusy = moveBusy[product.id]
                  const effectiveStock = pendingStock[product.id] ?? product.inStock
                  const isEditing = editingProductId === product.id
                  return (
                    <FadeRow key={product.id} id={`product-${product.id}`} className="rounded-xl border border-border bg-card">
                      {isEditing ? (
                        <InlineProductForm
                          product={product}
                          onSave={async (request) => { await saveProduct(request); setEditingProductId(null); }}
                          onCancel={() => setEditingProductId(null)}
                          inline={true}
                        />
                      ) : (
                        <>
                          <div className="flex items-center justify-between gap-3 p-3">
                            <div className="min-w-0 flex-1 flex items-center gap-3">
                              {product.image ? <img src={product.image} alt="" className="size-14 rounded-lg object-cover" /> : <div className="size-14 rounded-lg bg-secondary" />}
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-bold">{product.name}</p>
                                <p className="text-xs text-muted-foreground">₱{product.price} · {effectiveStock ? t('In stock') : t('Out of stock')}</p>
                              </div>
                            </div>
                            <ToggleSwitch
                              aria-label={t('{0}: in stock', product.name)}
                              checked={effectiveStock}
                              onChange={() => void toggleStock(product)}
                            />
                          </div>
                          <div className="border-t border-border flex items-center justify-between p-3">
                            <div className="flex items-center gap-1">
                              <Button
                                size="icon-sm"
                                variant="outline"
                                className="min-h-11 min-w-11"
                                aria-label={t('Move {0} up', product.name)}
                                disabled={index === 0 || isMoveBusy}
                                onClick={() => void moveProduct(product, -1)}
                              >
                                <ArrowUp aria-hidden="true" />
                              </Button>
                              <Button
                                size="icon-sm"
                                variant="outline"
                                className="min-h-11 min-w-11"
                                aria-label={t('Move {0} down', product.name)}
                                disabled={index === list.length - 1 || isMoveBusy}
                                onClick={() => void moveProduct(product, 1)}
                              >
                                <ArrowDown aria-hidden="true" />
                              </Button>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                className="min-h-11 px-3 gap-1.5"
                                aria-label={t('Edit {0}', product.name)}
                                onClick={() => setEditingProductId(product.id)}
                              >
                                <Pencil className="size-3.5" aria-hidden="true" />
                                <span className="text-xs font-medium">{t('Edit')}</span>
                              </Button>
                              <Button
                                variant="destructive"
                                className="min-h-11 gap-1.5 px-3"
                                aria-label={t('Delete {0}', product.name)}
                                onClick={() => void deleteProduct(product)}
                              >
                                <Trash2 className="size-3.5" aria-hidden="true" />
                                <span className="text-xs font-medium">{t('Delete')}</span>
                              </Button>
                            </div>
                          </div>
                        </>
                      )}
                    </FadeRow>
                  )
                })}
              </ul>
            )}
          </section>
        ) : null}
      </main>
    </>
  )
}

function InlineProductForm({
  product,
  onSave,
  onCancel,
  inline = false,
}: {
  product?: MerchantProductDTO
  onSave: (request: MerchantProductRequest) => Promise<void>
  onCancel: () => void
  inline?: boolean
}) {
  const [name, setName] = useState(product?.name ?? '')
  const [description, setDescription] = useState(product?.description ?? '')
  const [price, setPrice] = useState(String(product?.price ?? ''))
  const [inStock, setInStock] = useState(product?.inStock ?? true)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(product?.image ?? null)
  const [saving, setSaving] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!file) {
      setPreview(product?.image ?? null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file, product?.image])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    try {
      const uploaded = file ? await uploadMerchantProductImage(file) : product?.image ?? null
      await onSave({ name: name.trim(), description: description.trim() || null, image: uploaded, price: Number(price), inStock })
    } catch (error) {
      toast.error(t('Could not save product'), {
        description: error instanceof Error ? error.message : t('Please try again.'),
      })
    } finally {
      setSaving(false)
    }
  }

  const handlePhotoClick = () => inputRef.current?.click()

  const formClassName = inline
    ? 'space-y-3 p-4'
    : 'space-y-3 p-4 rounded-2xl border border-border bg-card'

  return (
    <form onSubmit={submit} className={formClassName}>
      <div className="flex flex-col gap-1.5"><Label htmlFor="product-name">{t('Name')}</Label><Input id="product-name" value={name} onChange={(event) => setName(event.target.value)} required autoFocus /></div>
      <div className="flex flex-col gap-1.5"><Label htmlFor="product-description">{t('Description')}</Label><Input id="product-description" value={description} onChange={(event) => setDescription(event.target.value)} /></div>
      <div className="flex flex-col gap-1.5"><Label htmlFor="product-price">{t('Price (₱)')}</Label><Input id="product-price" type="number" inputMode="decimal" min={0.01} step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} required className="appearance-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" /></div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="product-photo">{t('Product photo')}</Label>
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
        <div className="flex items-center gap-3">
          {preview ? (
            <img src={preview} alt={t('Preview')} className="h-16 w-16 rounded-lg object-cover border border-border" />
          ) : (
            <div className="h-16 w-16 rounded-lg bg-secondary border border-dashed border-border flex items-center justify-center">
              <Camera className="size-6 text-muted-foreground" aria-hidden="true" />
            </div>
          )}
          <Button type="button" variant="outline" onClick={handlePhotoClick}>
            <Camera className="size-3.5" aria-hidden="true" />
            {t('Change photo')}
          </Button>
        </div>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">{t('In stock')}</span>
        <ToggleSwitch
          aria-label={t('In stock')}
          checked={inStock}
          onChange={setInStock}
        />
      </div>
      <div className="flex gap-2">
        <Button type="button" variant="outline" className="flex-1" onClick={onCancel} disabled={saving}>{t('Cancel')}</Button>
        <Button type="submit" className="flex-1" disabled={saving}>{saving ? <BusyIcon /> : null}{t('Save')}</Button>
      </div>
    </form>
  )
}
