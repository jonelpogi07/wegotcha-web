import { useNavigate } from 'react-router'
import { openHomePinSheet } from '@/components/home-location-sheet'
import { Button } from '@/components/ui/button'
import { usePostJobModal } from '@/context/PostJobModalContext'
import { emptyArea, type AreaKind } from '@/lib/area'
import { t } from '@/lib/t'

/** On top of an Explore list: asks for the home pin, or says nothing is near yet and how to be the first. */
export function AreaCard({ card, kind }: { card: 'home' | 'empty' | null; kind: AreaKind }) {
  const navigate = useNavigate()
  const { open: openPostJob } = usePostJobModal()
  if (!card) return null
  const area = emptyArea(kind)
  const { title, body, action } = card === 'home'
    ? { title: t('Where are you?'), body: t('Set your home so we can show what is near you first. Only you can see it.'), action: t('Set my home') }
    : area
  return (
    <section aria-labelledby="area-card-heading" className="flex flex-col items-start gap-3 rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-4">
      <div>
        <h2 id="area-card-heading" className="text-sm font-bold text-[var(--accent-ink)]">{title}</h2>
        <p className="text-sm">{body}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button className="h-11 px-5 font-bold" onClick={() => (card === 'home' ? openHomePinSheet() : area.to ? navigate(area.to) : openPostJob())}>{action}</Button>
        {card === 'empty' ? <Button variant="outline" className="h-11 px-5 font-bold" onClick={() => navigate('/profile/invite')}>{t('Invite friends')}</Button> : null}
      </div>
    </section>
  )
}
