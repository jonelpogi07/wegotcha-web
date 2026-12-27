import { t } from '@/lib/t'
import { useId, useState } from 'react'
import { Camera, Loader2, X } from 'lucide-react'
import { toast } from 'sonner'
import { PhotoLightbox, type LightboxItem } from '@/components/photo-lightbox'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'

const items = (photos: string[], label: string) => photos.map<LightboxItem>((src, i) => ({ src, name: `${label} ${i + 1}`, isImage: true }))

/** Uploads on pick and lists the photos with a remove button each. The first photo is the cover. */
export function PhotoField({ label, photos, onChange, max, upload, onBusy }: {
  label: string
  photos: string[]
  onChange: (photos: string[]) => void
  max: number
  upload: (file: File) => Promise<string>
  /** Tells the form to wait: saving during an upload would lose the photo. */
  onBusy?: (busy: boolean) => void
}) {
  const inputId = useId()
  const [uploading, setUploading] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)

  async function pick(files: FileList | null) {
    const picked = Array.from(files ?? []).slice(0, max - photos.length)
    if (picked.length === 0) return
    setUploading(true)
    onBusy?.(true)
    const added: string[] = []
    try {
      for (const file of picked) added.push(await upload(file))
    } catch (e) {
      toast.error(t('Could not upload the photo'), { description: e instanceof Error ? e.message : t('Please try again.') })
    } finally {
      if (added.length) onChange([...photos, ...added])
      setUploading(false)
      onBusy?.(false)
    }
  }

  return (
    <div className="flex flex-col gap-2.5">
      <Label htmlFor={inputId}>{label}</Label>
      {photos.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {photos.map((url, index) => (
            <li key={url} className="relative">
              <button type="button" aria-label={t('View {0} {1}', label, index + 1)} onClick={() => setLightboxIndex(index)}
                className="block cursor-zoom-in rounded-xl">
                <img src={url} alt="" className="size-20 rounded-xl object-cover" />
              </button>
              {/* Off while uploading: the finished upload adds to the list as it was when it started. */}
              <button type="button" aria-label={t('Remove photo {0}', index + 1)} disabled={uploading}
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
      <Button type="button" variant="outline" disabled={uploading || photos.length >= max}
        onClick={() => document.getElementById(inputId)?.click()}>
        {uploading ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Camera aria-hidden="true" />}
        {uploading ? t('Uploading…') : t('Add photos')}
      </Button>
      <PhotoLightbox immersive items={items(photos, label)} index={lightboxIndex} onClose={() => setLightboxIndex(null)} onIndexChange={setLightboxIndex} />
    </div>
  )
}

/** Small photos that open full screen. Nothing when there are none. */
export function PhotoStrip({ photos, label }: { photos: string[] | null | undefined; label: string }) {
  const [index, setIndex] = useState<number | null>(null)
  if (!photos?.length) return null
  return (
    <>
      <ul className="mt-1 flex flex-wrap gap-2">
        {photos.map((src, i) => (
          <li key={src}>
            <button type="button" aria-label={t('View {0} {1}', label, i + 1)} onClick={() => setIndex(i)} className="block cursor-zoom-in rounded-lg">
              <img src={src} alt="" loading="lazy" className="size-16 rounded-lg object-cover" />
            </button>
          </li>
        ))}
      </ul>
      <PhotoLightbox immersive items={items(photos, label)} index={index} onClose={() => setIndex(null)} onIndexChange={setIndex} />
    </>
  )
}
