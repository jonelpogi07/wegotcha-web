import { t } from '@/lib/t'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { LocationSelect } from '@/components/ui/location-select'
import { VenuePinField } from '@/components/location/venue-pin-field'
import { PaymentMethodPicker } from '@/components/rider-order/payment-method-picker'
import { useLandmark } from '@/hooks/use-landmark'
import { useSaveHomePin } from '@/hooks/use-save-home-pin'
import { useCodStatus, useDeliveryQuote, useRefreshAll } from '@/hooks/use-api'
import { usePhoneGate } from '@/components/phone-gate'
import { defaultLocationKey } from '@/lib/locations'
import { formatPeso } from '@/lib/rider-order'
import { useAuth } from '@/lib/auth'
import { loginHref } from '@/components/require-auth'
import { api } from '@/services/api'
import { cn } from '@/lib/utils'
import type { MerchantDTO, Pin, RiderPaymentMethod } from '@/types'
import type { ProductSelection } from './product-picker'

/** Checkout: drop-off pin, delivery quote, payment method, place order. */
export function GenerateGigModal({
  open,
  onClose,
  merchant,
  selection,
}: {
  open: boolean
  onClose: () => void
  merchant: MerchantDTO
  selection: Record<number, ProductSelection>
}) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const refreshAll = useRefreshAll()
  const saveHomePin = useSaveHomePin()
  const { ensurePhone, phoneGate } = usePhoneGate()
  const [pickedLocation, setLocationKey] = useState<string | null>(null)
  const locationKey = pickedLocation ?? defaultLocationKey(user)
  const [saveAsHome, setSaveAsHome] = useState(true)
  const homePin: Pin | null = user?.homeLat != null && user?.homeLng != null
    ? { lat: user.homeLat, lng: user.homeLng, label: null }
    : null
  const [dropoff, setDropoff] = useState<Pin | null | undefined>(homePin)
  const { landmark, setLandmark, remember: rememberLandmark } = useLandmark(locationKey)
  const [paymentMethod, setPaymentMethod] = useState<RiderPaymentMethod>('ONLINE_PAYMENT')
  const [placing, setPlacing] = useState(false)

  const products = merchant.products.filter((item) => selection[item.id]?.quantity > 0)
  const itemSubtotal = products.reduce(
    (sum, item) => sum + item.price * selection[item.id].quantity,
    0,
  )
  const storePin = merchant.lat != null && merchant.lng != null
    ? { lat: merchant.lat, lng: merchant.lng, label: merchant.name }
    : null
  const { data: quote, error: quoteError, isLoading: quoteLoading } = useDeliveryQuote(storePin, dropoff ?? null)
  const feePercent = merchant.completionFeePercent ?? 10
  const serviceFee = itemSubtotal > 0 ? Math.ceil(itemSubtotal * feePercent / 100) : 0
  const total = itemSubtotal + serviceFee + (quote?.deliveryFee ?? 0)
  const { data: cod } = useCodStatus(total)

  async function placeOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!dropoff) {
      toast.error(t('Drop your delivery pin on the map.'))
      return
    }
    if (!quote) {
      toast.error(t('Wait for the delivery fee, then try again.'))
      return
    }
    if (!locationKey) {
      toast.error(t('Choose a place first.'))
      return
    }
    if (!(await ensurePhone())) return
    const [barangay, city] = locationKey.split('|')
    setPlacing(true)
    try {
      const order = await api.merchantOrders.place({
        merchantId: merchant.id,
        items: products.map((product) => ({
          productId: product.id,
          quantity: selection[product.id].quantity,
          notes: selection[product.id].notes.trim() || undefined,
        })),
        paymentMethod,
        barangay,
        city,
        landmark: landmark.trim() || undefined,
        dropoff: { lat: dropoff.lat, lng: dropoff.lng, label: dropoff.label ?? null },
      })
      rememberLandmark()
      await saveHomePin(dropoff, saveAsHome, locationKey)
      await refreshAll()
      onClose()
      navigate(`/orders/${order.id}`)
    } catch (cause) {
      toast.error(t('Could not place the order'), { description: cause instanceof Error ? cause.message : t('Please try again.') })
    } finally {
      setPlacing(false)
    }
  }

  return (
    <>
      <BottomSheetModal isOpen={open} onClose={onClose} title={t('Place order')}>
        {!user ? (
          <div className="space-y-4 p-5 text-center">
            <p className="text-sm text-muted-foreground">{t('Log in to place this order.')}</p>
            <Link to={loginHref(`/merchants/${merchant.id}`)} className={cn(buttonVariants(), 'w-full')}>{t('Log in to continue')}</Link>
          </div>
        ) : !storePin ? (
          <div className="space-y-2 p-5 text-center">
            <p className="font-semibold">{t('This store is not taking orders yet')}</p>
            <p className="text-sm text-muted-foreground">{t('The owner has not set the store pin.')}</p>
          </div>
        ) : (
          <form onSubmit={placeOrder} className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4">
              <section className="rounded-2xl bg-secondary p-3" aria-label={t('Order summary')}>
                <h3 className="font-bold">{merchant.name}</h3>
                <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                  {products.map((product) => (
                    <li key={product.id} className="flex justify-between gap-2">
                      <span>{selection[product.id].quantity} × {product.name}</span>
                      <span>{formatPeso(selection[product.id].quantity * product.price)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 space-y-1 border-t border-border pt-2 text-sm">
                  <p className="flex justify-between"><span>{t('Item subtotal')}</span><span>{formatPeso(itemSubtotal)}</span></p>
                  {serviceFee > 0 ? (
                    <p className="flex justify-between"><span>{t('Service fee ({0}%)', feePercent)}</span><span>{formatPeso(serviceFee)}</span></p>
                  ) : null}
                  <p className="flex justify-between">
                    <span>
                      {t('Delivery fee')}
                      {quote?.distanceEstimated ? <span className="ml-1 text-xs text-muted-foreground">{t('(estimated)')}</span> : null}
                    </span>
                    <span>{quote ? formatPeso(quote.deliveryFee) : quoteLoading ? '…' : '—'}</span>
                  </p>
                  <p className="flex justify-between font-extrabold">
                    <span>{t('Total payable to store')}</span>
                    <span>{quote ? formatPeso(total) : '—'}</span>
                  </p>
                  {quote ? (
                    <p className="text-xs text-muted-foreground">
                      {t('{0} km{1}', quote.distanceKm.toFixed(1), quote.distanceEstimated ? ' ' + t('estimated') : ' ' + t('by road'))}
                    </p>
                  ) : null}
                </div>
              </section>

              {quoteError ? (
                <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
                  {quoteError instanceof Error ? quoteError.message : t('Could not get a delivery fee.')}
                </p>
              ) : null}

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="merchant-order-location">{t('Delivery barangay')}</Label>
                <LocationSelect id="merchant-order-location" value={locationKey} onValueChange={setLocationKey} required />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="merchant-order-landmark">{t('Landmark (optional)')}</Label>
                <Input id="merchant-order-landmark" value={landmark} onChange={(event) => setLandmark(event.target.value)} />
              </div>
              <VenuePinField
                kind="delivery"
                homePin={homePin}
                value={dropoff}
                onChange={setDropoff}
                saveAsHome={saveAsHome}
                onSaveAsHomeChange={setSaveAsHome}
              />

              <PaymentMethodPicker cod={cod} value={paymentMethod} onChange={setPaymentMethod} />

              <p className="text-xs text-muted-foreground">
                {t('The store confirms first and costs you nothing until then. After that, you pay the store with GCash. The store hands the delivery fee to the rider.')}
              </p>
            </div>
            <div className="shrink-0 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Button className="h-12 w-full font-bold" type="submit" disabled={placing || !quote || Boolean(quoteError) || products.length === 0}>
                {placing ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
                {t('Place order')}
              </Button>
            </div>
          </form>
        )}
      </BottomSheetModal>
      {phoneGate}
    </>
  )
}
