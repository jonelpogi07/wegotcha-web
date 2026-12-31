import { t } from '@/lib/t'
import { useState } from 'react'
import { toast } from 'sonner'
import { CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { PhotoField } from '@/components/photo-field'
import { MAX_REVIEW_PHOTOS, uploadReviewPhoto } from '@/lib/upload'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { StarInput, Stars } from '@/components/rating'
import { UserAvatar } from '@/components/user-avatar'
import { useRefreshAll } from '@/hooks/use-api'
import { api } from '@/services/api'
import type { JobPostDTO, UserSummaryDTO, ReviewDTO } from '@/types'
import { celebrate, done, justFinished } from '@/lib/done'
import { isDirectBooking, parseHours } from '@/lib/service-booking'
import { HoursBox } from '@/components/work-done'
import { waitingStore } from '@/lib/waiting-store'
import { BusyIcon } from '@/components/done'

export function RatingModal({
  job,
  counterparty,        // the person being rated (gigster for client, client for gigster)
  open,
  onOpenChange,
  myReview,            // the review the current user already wrote for this job (if any)
  hasRatedByMe,        // whether current user has already rated the counterparty
}: {
  job: JobPostDTO
  counterparty: UserSummaryDTO
  open: boolean
  onOpenChange: (open: boolean) => void
  myReview?: ReviewDTO | null
  hasRatedByMe: boolean
}) {
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [photos, setPhotos] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [typedHours, setTypedHours] = useState<string | null>(null)
  const hours = typedHours ?? (job.hoursWorked ? String(job.hoursWorked) : '')
  const needsHours = job.status !== 'COMPLETED' && job.compensationType === 'HOURLY'
  const refreshAll = useRefreshAll()

  // If already rated, pre-fill the rating
  if (hasRatedByMe && rating === 0 && myReview) {
    setRating(myReview.rating)
    setComment(myReview.comment || '')
    setPhotos(myReview.photos ?? [])
  }

  async function submit() {
    if (rating === 0) return
    setSubmitting(true)
    try {
      if (job.status !== 'COMPLETED') {
        try {
          await api.jobs.complete(job.id, needsHours ? parseHours(hours) ?? undefined : undefined)
          justFinished(waitingStore, `job:${job.id}`, 'over') // they tapped it, so no second pop-up
        } catch (e) {
          toast.error(t('Could not mark it completed'), { description: e instanceof Error ? e.message : t('Please try again in a moment.') })
          return
        }
      }

      // The backend works out who gets rated from the job itself.
      try {
        await api.jobs.review(job.id, { rating, comment, photos })
      } catch (e) {
        toast.error(job.status !== 'COMPLETED' ? t('Gig completed, but your rating didn\'t save') : t('Could not submit rating'), {
          description: e instanceof Error ? e.message : t('Please try again in a moment.'),
        })
        await refreshAll()
        return
      }
      setSubmitted(true)
      const thanks = { description: t('Thanks for rating {0}.', counterparty.fullName.split(' ')[0]) }
      if (job.status === 'COMPLETED') await done(t('Rating sent'), thanks)
      else await celebrate(isDirectBooking(job) ? t('Booking completed!') : t('Gig completed!'), thanks)
      onOpenChange(false)
      await refreshAll()
    } finally {
      setSubmitting(false)
    }
  }

  const ratingLabel = hasRatedByMe
    ? t('You rated {0}', counterparty.fullName.split(' ')[0])
    : t('How was {0}?', counterparty.fullName)

  return (
    <Dialog open={open} onOpenChange={(next) => !uploading && onOpenChange(next)}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{hasRatedByMe ? t('Edit Rating') : job.status === 'COMPLETED' ? t('Rate {0}', counterparty.fullName.split(' ')[0]) : t('Mark Completed & Rate')}</DialogTitle>
          <DialogDescription className="text-pretty">{job.title}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-2 py-2">
          <UserAvatar user={counterparty} className="size-14 text-lg" />
          <p className="font-semibold">{ratingLabel}</p>
          {hasRatedByMe && submitted ? (
            <div className="flex items-center gap-2 text-sm text-success-ink">
              <CheckCircle2 className="size-4" aria-hidden="true" />
              {t('Rated')}{' '}<Stars value={rating} />
            </div>
          ) : (
            <StarInput value={rating} onChange={setRating} />
          )}
        </div>

        {needsHours ? <HoursBox value={hours} onChange={setTypedHours} disabled={submitting} /> : null}
        <div className="flex flex-col gap-2">
          <Label htmlFor="rating-comment">{t('Review (optional)')}</Label>
          <Textarea
            id="rating-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={t('On time, maayos ang trabaho, would hire again...')}
            rows={3}
          />
          <PhotoField label={t('Photos (optional)')} photos={photos} onChange={setPhotos} max={MAX_REVIEW_PHOTOS} upload={uploadReviewPhoto} onBusy={setUploading} />
        </div>

        {hasRatedByMe && myReview && (
          <div className="rounded-lg bg-muted/50 p-3 text-sm">
            <p className="font-medium text-muted-foreground">{t('Your previous rating:')}</p>
            <div className="flex items-center gap-2 mt-1">
              <Stars value={myReview.rating} />
              <span className="font-semibold">{myReview.rating} / 5</span>
              {myReview.comment && (
                <span className="text-muted-foreground">&mdash; {myReview.comment}</span>
              )}
            </div>
          </div>
        )}

        <DialogFooter>
          <Button
            className="h-11 min-h-[44px] w-full"
            disabled={rating === 0 || submitting || uploading || (needsHours && parseHours(hours) == null)}
            onClick={submit}
          >
            {submitting ? <BusyIcon /> : null}
            {hasRatedByMe ? t('Update Rating') : job.status === 'COMPLETED' ? t('Send rating') : t('Complete & Rate')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
