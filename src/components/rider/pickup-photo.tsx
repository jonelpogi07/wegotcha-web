import { Camera } from 'lucide-react'
import { toast } from 'sonner'
import { t } from '@/lib/t'
import { buttonVariants } from '@/components/ui/button'
import { cloudinaryUrl } from '@/lib/cloudinary'
import { uploadOrderProof } from '@/lib/upload'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'
import type { MerchantOrderDTO } from '@/types'

/** The rider's photo of the items, taken before they leave the store. The code still works without it, so a broken camera never stops a delivery. */
export function TakePickupPhoto({ order, busy, run }: { order: MerchantOrderDTO; busy: boolean; run: (action: () => Promise<MerchantOrderDTO>, success: string) => Promise<void> }) {
  const taken = Boolean(order.pickupPhotoUrl)
  return (
    <div className="flex flex-col gap-2">
      <PickupPhoto url={order.pickupPhotoUrl} />
      {/* capture opens the camera on phones; a computer still shows its file picker. */}
      <label className={cn(buttonVariants({ variant: taken ? 'outline' : 'default' }), 'h-11 w-full cursor-pointer font-bold focus-within:ring-2 focus-within:ring-ring', busy && 'pointer-events-none opacity-50')}>
        <Camera aria-hidden="true" />
        {taken ? t('Take the photo again') : t('Take a photo of the items')}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            if (!file.type.startsWith('image/')) return void toast.error(t('Please try again.'))
            void run(async () => api.merchantOrders.pickupPhoto(order.id, await uploadOrderProof(file)), t('Photo saved'))
          }}
        />
      </label>
      {taken ? null : <p className="text-[13px] text-muted-foreground">{t('It protects you if the client says something is missing or damaged.')}</p>}
    </div>
  )
}

/** What the rider picked up, for everyone on the order. */
export function PickupPhoto({ url }: { url?: string | null }) {
  if (!url) return null
  return (
    <a href={url} target="_blank" rel="noreferrer" className="flex w-fit items-center gap-3 rounded-xl text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <img src={cloudinaryUrl(url, 200)} alt="" className="size-14 rounded-xl border border-border object-cover" />
      {t('Photo of the items at pickup')}
    </a>
  )
}
