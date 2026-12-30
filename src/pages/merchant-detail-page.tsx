import { t } from '@/lib/t'
import { deliveryNote } from '@/lib/area'
import { homeOf, pinKm } from '@/lib/geo'
import { useSystemSettings } from '@/hooks/use-system-settings'
import { storeClosedReason } from '@/lib/service-booking'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Store } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PageHeader } from '@/components/layout/app-shell'
import { ProductPicker, type ProductSelection } from '@/components/merchant/product-picker'
import { GenerateGigModal } from '@/components/merchant/generate-gig-modal'
import { ServiceFeeNote } from '@/components/service-fee-note'
import { ListingReviews } from '@/components/listing-reviews'
import { VerifiedBadge } from '@/components/badges'
import { RatingInline } from '@/components/rating'
import { useAuth } from '@/lib/auth'
import { useMerchant, useMerchantOrder } from '@/hooks/use-api'
import { MERCHANT_CATEGORY_LABELS, formatPeso } from '@/lib/format'
import { SEARCHABLE_MENU, searchProducts } from '@/lib/catalog-search'
import { refillBasket, refillNote } from '@/lib/order-again'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { SaveButton, ShareButton } from '@/components/listing-actions'
import { ReportListingButton } from '@/components/listing-report-button'
import { BrandLoader } from '@/components/brand-loader'

export function MerchantDetailPage() {
  const { id } = useParams()
  const merchantId = Number(id)
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data: merchant, error, isLoading } = useMerchant(merchantId)
  const [selection, setSelection] = useState<Record<number, ProductSelection>>({})
  const { data: settings } = useSystemSettings()
  const [confirming, setConfirming] = useState(false)
  const [find, setFind] = useState('')
  // Order again: fill the basket once from that order, then it is the person's to change.
  const [params] = useSearchParams()
  const again = params.get('again')
  const { data: oldOrder } = useMerchantOrder(again ? Number(again) : null)
  const [refilled, setRefilled] = useState<string | null>(null)
  useEffect(() => {
    if (refilled != null || !merchant || oldOrder?.merchantId !== merchant.id) return
    const { selection: basket, missing } = refillBasket(oldOrder.items, merchant.products)
    setSelection(basket)
    setRefilled(refillNote(missing))
  }, [merchant, oldOrder, refilled])
  useDocumentTitle(merchant ? merchant.name : t('Storefront'))


  if (!Number.isFinite(merchantId)) {
    navigate('/explore?tab=merchant', { replace: true })
    return null
  }
  if (isLoading) {
    return <div className="flex flex-1 items-center justify-center" role="status"><BrandLoader /><span className="sr-only">{t('Loading store')}</span></div>
  }
  if (error || !merchant) {
    return (
      <>
        <PageHeader title={t('Store not found')} action={<Link to="/explore?tab=merchant" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>{t('Stores')}</Link>} />
        <p role="alert" className="m-4 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
          {error?.message ?? t('This store may have been removed.')}
        </p>
      </>
    )
  }

  const selectedCount = Object.values(selection).reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = merchant.products.reduce((sum, product) => sum + Number(product.price) * (selection[product.id]?.quantity ?? 0), 0)
  const delivery = deliveryNote(merchant, pinKm(homeOf(user), merchant), settings?.riderMaxKm)
  const isMine = user?.id === merchant.ownerId
  const products = merchant.products.filter((item) => item.inStock)
  const shown = searchProducts(merchant.products, find)

  return (
    <>
      <PageHeader
        title={merchant.name}
        backTo="/explore?tab=merchant"
        action={
          <>
            <ShareButton path={`/merchants/${merchant.id}`} name={merchant.name} />
            <SaveButton kind="MERCHANT" id={merchant.id} name={merchant.name} ownerId={merchant.ownerId} />
          </>
        }
      />
      <main className="flex-1 pb-28">
        <section className="relative">
          {merchant.bannerImage ? (
            <img src={merchant.bannerImage} alt="" className="h-52 w-full object-cover" />
          ) : (
            <div className="flex h-52 items-center justify-center bg-secondary text-muted-foreground"><Store className="size-12" aria-hidden="true" /></div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-4 pt-12 text-white">
            <div className="flex flex-wrap gap-1.5">
              {merchant.categories.map((cat) => (
                <span key={cat} className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold uppercase">{MERCHANT_CATEGORY_LABELS[cat]}</span>
              ))}
            </div>
            <h1 className="mt-2 text-2xl font-extrabold">{merchant.name}</h1>
            {merchant.tagline ? <p className="text-sm">{merchant.tagline}</p> : null}
          </div>
        </section>
        <div className="space-y-4 px-4 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
            {merchant.isVerified ? <VerifiedBadge kind="partner" /> : null}
            <RatingInline average={merchant.ratingAverage} count={merchant.ratingCount} className="text-sm" />
            <span>{merchant.barangay}, {merchant.city}</span>
            <span>{t('{0}–{1} min prep', merchant.prepTimeMin, merchant.prepTimeMax)}</span>
            <span>{merchant.open24Hours ? t('Open 24 hours') : `${merchant.openTime}–${merchant.closeTime}`}</span>
          </div>
          {isMine ? <p className="rounded-xl bg-muted p-3 text-center text-sm font-semibold text-muted-foreground">{t('This is your store. Customers order here.')}</p> : null}
          {merchant.lat == null || merchant.lng == null ? (
            <p className="rounded-xl bg-warning-soft p-3 text-center text-sm font-semibold text-warning-ink">
              {t('Store location not set — ordering is unavailable until the owner adds a store pin.')}
            </p>
          ) : !merchant.acceptingOrders ? (
            <p className="rounded-xl bg-muted p-3 text-center text-sm font-semibold text-muted-foreground">
              {storeClosedReason(merchant)}
            </p>
          ) : (
            <>
              {delivery ? <p className="rounded-xl bg-warning-soft p-3 text-center text-sm font-semibold text-warning-ink">{delivery.text}</p> : null}
              <div>
                <h2 className="text-lg font-extrabold">{t('Menu & products')}</h2>
                <ServiceFeeNote percent={merchant.completionFeePercent} />
              </div>
              {refilled ? <p role="status" className="rounded-xl bg-primary-soft p-3 text-sm text-[var(--accent-ink)]">{refilled}</p> : null}
              {products.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">{t('No products are in stock right now.')}</p>
              ) : (
                <>
                {merchant.products.length >= SEARCHABLE_MENU ? (
                  <Input type="search" value={find} onChange={(event) => setFind(event.target.value)} aria-label={t('Search in this store')} placeholder={t('Search in this store')} className="h-11 rounded-xl" />
                ) : null}
                {shown.length === 0 ? <p role="status" className="p-4 text-center text-sm text-muted-foreground">{t('Nothing here matches "{0}".', find.trim())}</p> : null}
                <ProductPicker
                  products={shown}
                  selection={selection}
                  onChange={(productId, value) => setSelection((current) => {
                    const next = { ...current }
                    if (value) next[productId] = value
                    else delete next[productId]
                    return next
                  })}
                />
                </>
              )}
            </>
          )}
          <ListingReviews kind="merchants" id={merchant.id} />
          <ReportListingButton kind="MERCHANT" targetId={merchant.id} title={merchant.name} />
        </div>
      </main>
      {!isMine && !delivery?.blocks && merchant.acceptingOrders && merchant.lat != null && selectedCount > 0 ? (
        // Anchored like the bottom nav (fixed on phones, absolute in the desktop frame), flush on top of its h-16 + border.
        <div className="fixed inset-x-0 bottom-[calc(4rem+1px+env(safe-area-inset-bottom))] z-30 mx-auto w-full max-w-md border-t border-border bg-background px-4 pt-3 pb-3 sm:absolute animate-in slide-in-from-bottom fade-in duration-300 ease-out motion-reduce:animate-none">
          <Button className="h-12 w-full text-base font-bold" onClick={() => setConfirming(true)}>
            {t('Place order · {0} {1} ({2})', selectedCount, selectedCount === 1 ? t('item') : t('items'), formatPeso(subtotal))}
          </Button>
          <p className="mt-1.5 text-center text-xs text-muted-foreground">{t('The service fee and delivery fee are shown on the next step.')}</p>
        </div>
      ) : null}
      <GenerateGigModal open={confirming} onClose={() => setConfirming(false)} onPlaced={() => { setConfirming(false); setSelection({}) }} merchant={merchant} selection={selection} />
    </>
  )
}
