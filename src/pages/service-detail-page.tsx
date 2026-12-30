import { t } from '@/lib/t'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Wrench } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { PageHeader } from '@/components/layout/app-shell'
import { ServiceFeeNote } from '@/components/service-fee-note'
import { PackagePicker } from '@/components/service/package-picker'
import { BookServiceModal } from '@/components/service/book-service-modal'
import { ListingReviews } from '@/components/listing-reviews'
import { Photo } from '@/components/photo-pager'
import { PhotoLightbox } from '@/components/photo-lightbox'
import { RatingInline } from '@/components/rating'
import { VerifiedBadge } from '@/components/badges'
import { useServiceProvider } from '@/hooks/use-api'
import { SERVICE_CATEGORY_LABELS } from '@/lib/format'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { SaveButton, ShareButton } from '@/components/listing-actions'
import { ReportListingButton } from '@/components/listing-report-button'
import { BrandLoader } from '@/components/brand-loader'

export function ServiceDetailPage() {
  const { id } = useParams()
  const providerId = Number(id)
  const navigate = useNavigate()
  const { data: provider, error, isLoading } = useServiceProvider(providerId)
  const [selected, setSelected] = useState<number[]>([])
  const [lightbox, setLightbox] = useState<number | null>(null)
  const [confirming, setConfirming] = useState(false)
  useDocumentTitle(provider ? provider.name : t('Service Provider'))

  if (!Number.isFinite(providerId)) {
    navigate('/explore?tab=services', { replace: true })
    return null
  }
  if (isLoading) {
    return <div className="flex flex-1 items-center justify-center" role="status"><BrandLoader /><span className="sr-only">{t('Loading service provider')}</span></div>
  }
  if (error || !provider) {
    return (
      <>
        <PageHeader title={t('Provider not found')} action={<Link to="/explore?tab=services" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>{t('Services')}</Link>} />
        <p role="alert" className="m-4 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
          {error?.message ?? t('This service provider may have been removed.')}
        </p>
      </>
    )
  }

  const packages = provider.packages.filter((item) => item.isActive)
  const photos = [provider.thumbnailImage, ...packages.map((item) => item.image)].filter((src): src is string => Boolean(src))

  return (
    <>
      <PageHeader
        title={provider.name}
        backTo="/explore?tab=services"
        action={
          <>
            <ShareButton path={`/services/${provider.id}`} name={provider.name} />
            <SaveButton kind="SERVICE" id={provider.id} name={provider.name} ownerId={provider.ownerId} />
          </>
        }
      />
      <main className="flex-1 pb-28">
        {provider.thumbnailImage ? (
          <button type="button" aria-label={t('View photos')} onClick={() => setLightbox(0)} className="block aspect-[4/3] w-full bg-secondary outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset">
            <Photo src={provider.thumbnailImage} alt="" width={1080} />
          </button>
        ) : (
          <div className="flex h-40 items-center justify-center bg-secondary text-muted-foreground"><Wrench className="size-10" aria-hidden="true" /></div>
        )}
        <section className="px-4 pt-4">
          <div className="flex items-center gap-1.5">
            <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--accent-ink)]">{SERVICE_CATEGORY_LABELS[provider.category]}</span>
            {provider.isVerified ? <VerifiedBadge kind="partner" compact /> : null}
          </div>
          <h1 className="mt-1 text-2xl font-extrabold">{provider.name}</h1>
          <RatingInline average={provider.ratingAverage} count={provider.ratingCount} />
          {provider.responseTimeEstimate ? <p className="mt-1 text-xs text-muted-foreground">{t('Response time: {0}', provider.responseTimeEstimate)}</p> : null}
        </section>
        <div className="space-y-4 px-4 py-4">
          {provider.bio ? <p className="text-sm leading-relaxed text-muted-foreground">{provider.bio}</p> : null}
          <p className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{provider.barangay}, {provider.city}</span><span>{t('Starting at ₱{0}', provider.startingRate)}</span>
          </p>
          {!provider.isAvailable ? (
            <p className="rounded-xl bg-muted p-3 text-center text-sm font-semibold text-muted-foreground">{t('This provider is currently unavailable.')}</p>
          ) : (
            <>
              <div>
                <h2 className="text-lg font-extrabold">{t('Service packages')}</h2>
                <ServiceFeeNote percent={provider.serviceFeePercent} />
              </div>
              {packages.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">{t('No active packages are available right now.')}</p>
              ) : (
                <PackagePicker packages={packages} selected={selected} onToggle={(packageId) => setSelected((current) =>
                  current.includes(packageId) ? current.filter((id) => id !== packageId) : [...current, packageId],
                )} />
              )}
            </>
          )}
          <ListingReviews kind="serviceProviders" id={provider.id} />
          <ReportListingButton kind="SERVICE" targetId={provider.id} title={provider.name} />
        </div>
      </main>
      {provider.isAvailable ? (
        <div className="sticky bottom-0 border-t border-border bg-background/95 p-4 backdrop-blur">
          <Button variant="pill" size={null} className="w-full" disabled={selected.length === 0} onClick={() => setConfirming(true)}>
            {t('Book Service{0}', selected.length ? ' ' + t('· {0} package{1}', selected.length, selected.length === 1 ? '' : 's') : '')}
          </Button>
          {selected.length === 0 ? <p className="mt-1 text-center text-xs text-muted-foreground">{t('Choose at least one package to continue.')}</p> : null}
        </div>
      ) : null}
      <PhotoLightbox immersive items={photos.map((src, i) => ({ src, name: `${provider.name} ${i + 1}`, isImage: true }))} index={lightbox} onClose={() => setLightbox(null)} onIndexChange={setLightbox} />
      <BookServiceModal open={confirming} onClose={() => setConfirming(false)} provider={provider} packageIds={selected} onBooked={() => setSelected([])} />
    </>
  )
}
