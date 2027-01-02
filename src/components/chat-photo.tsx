import { t } from '@/lib/t'
import { useEffect, useState } from 'react'
import { PhotoLightbox } from '@/components/photo-lightbox'
import { cn } from '@/lib/utils'

/** A stored chat photo. The link is used as it is: every resized copy would cost credits. */
export function ChatPhoto({ url, alt, className }: { url: string; alt: string; className?: string }) {
  const [index, setIndex] = useState<number | null>(null)
  return (
    <>
      <button type="button" onClick={() => setIndex(0)} className={cn('block size-56 overflow-hidden rounded-2xl bg-secondary outline-none focus-visible:ring-3 focus-visible:ring-ring/50', className)}>
        <img src={url} alt={alt} loading="lazy" className="size-full object-cover" />
      </button>
      <PhotoLightbox items={[{ src: url, name: t('Photo'), isImage: true }]} index={index} onClose={() => setIndex(null)} onIndexChange={setIndex} immersive />
    </>
  )
}

/** A picked photo that is not stored yet. Its object URL is freed when it leaves the screen. */
export function FileImage({ file, alt, className }: { file: File; alt: string; className?: string }) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    const next = URL.createObjectURL(file)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [file])
  return <img src={url} alt={alt} className={className} />
}
