import { t } from './t.ts'
import { serverReason } from './photo-limits.ts'
import { API_BASE_URL } from '@/services/api'
import { tokenStorage } from '@/services/token'
import { assertImageSize, assertSourceImage, toUploadableImage } from '@/lib/image'

/** Uploads an image to `/uploads/{folder}` and returns its public URL. */
async function uploadImage(original: File, folder: string): Promise<string> {
  // The picked file may be a huge iPhone photo; it is scaled down before it is measured again.
  assertSourceImage(original)
  const file = await toUploadableImage(original)
  assertImageSize(file)
  const formData = new FormData()
  formData.append('file', file)
  const res = await fetch(`${API_BASE_URL}/uploads/${folder}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${tokenStorage.get() ?? ''}`,
    },
    body: formData,
    signal: AbortSignal.timeout?.(120_000),
  }).catch(() => {
    throw new Error(t('The photo could not be sent. Check your connection and try again.'))
  })
  if (!res.ok) {
    const message = await res
      .json()
      .then((body: { message?: string }) => body?.message)
      .catch(() => undefined)
    throw new Error(message ? serverReason(message) : t('Upload failed'))
  }
  const data = (await res.json()) as { url: string }
  return data.url
}

export function uploadProfileImage(file: File): Promise<string> {
  return uploadImage(file, 'profile')
}

export function uploadGigImage(file: File): Promise<string> {
  return uploadImage(file, 'gig')
}

export function uploadMerchantImage(file: File): Promise<string> {
  return uploadImage(file, 'merchant')
}

export function uploadMerchantProductImage(file: File): Promise<string> {
  return uploadImage(file, 'merchant-product')
}

export function uploadServiceProviderImage(file: File): Promise<string> {
  return uploadImage(file, 'service-provider')
}

export function uploadServicePackageImage(file: File): Promise<string> {
  return uploadImage(file, 'service-package')
}

/** Properties reuse the service-provider folder: same image pipeline, no extra backend upload route. */
export function uploadPropertyImage(file: File): Promise<string> {
  return uploadImage(file, 'service-provider')
}

/** Reuses the service-package folder: same image pipeline, no extra backend upload route. */
export function uploadGigsterServiceImage(file: File): Promise<string> {
  return uploadImage(file, 'service-package')
}

export const MAX_REVIEW_PHOTOS = 4

export function uploadReviewPhoto(file: File): Promise<string> {
  return uploadImage(file, 'review')
}

export function uploadAppealEvidence(file: File): Promise<string> {
  return uploadImage(file, 'appeal')
}

export function uploadTopupProof(file: File): Promise<string> {
  return uploadImage(file, 'topup')
}

/** Client payment proof for a rider order. */
export function uploadOrderProof(file: File): Promise<string> {
  return uploadImage(file, 'order-proof')
}

/** A Partner Rider's GCash QR. */
export function uploadRiderDocument(file: File): Promise<string> {
  return uploadImage(file, 'rider-document')
}
