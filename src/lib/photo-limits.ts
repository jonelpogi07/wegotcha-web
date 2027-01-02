import { t } from './t.ts'

/** The server's refusal in the chosen language. Each line is spelled out so the Tagalog check sees it. */
export function serverReason(message: string): string {
  const limits: Record<string, string> = {
    "You've reached the limit for active gigs. Finish or cancel one to post another.": t("You've reached the limit for active gigs. Finish or cancel one to post another."),
    "You've reached today's limit for gig photos. Please try again tomorrow.": t("You've reached today's limit for gig photos. Please try again tomorrow."),
    "You've reached today's limit for profile photos. Please try again tomorrow.": t("You've reached today's limit for profile photos. Please try again tomorrow."),
    "You've reached today's limit for review photos. Please try again tomorrow.": t("You've reached today's limit for review photos. Please try again tomorrow."),
  }
  return limits[message] ?? t(message)
}

/** Links for `images`, in their order. Each stored link is kept in `sent`, so a retry does not upload that photo again. */
export async function photoUrls(
  images: { id: string; url: string; file?: File }[],
  sent: Map<string, string>,
  upload: (file: File) => Promise<string>,
): Promise<string[]> {
  // Waits for every upload: failing early would let a retry send the ones still on their way twice.
  const results = await Promise.allSettled(images.map(async (image) => {
    if (!image.file) return image.url
    const url = sent.get(image.id) ?? await upload(image.file)
    sent.set(image.id, url)
    return url
  }))
  return results.map((result) => {
    if (result.status === 'rejected') throw result.reason
    return result.value
  })
}
