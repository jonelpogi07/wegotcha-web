import { t } from '@/lib/t'
import { useState } from 'react'
import { Heart, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useFavorites } from '@/hooks/use-api'
import type { BusinessKind } from '@/lib/staff'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'

/** The phone's own share list, or a copied link where the browser has none. */
export async function shareLink(path: string, title: string, text?: string) {
  const url = window.location.origin + path
  try {
    if (navigator.share) await navigator.share({ title, text, url })
    else {
      await navigator.clipboard.writeText(text ? `${text} ${url}` : url)
      toast.success(t('Link copied'))
    }
  } catch (cause) {
    if (!(cause instanceof Error && cause.name === 'AbortError')) toast.error(t('Could not share it'), { description: url })
  }
}

export function ShareButton({ path, name }: { path: string; name: string }) {
  return (
    <Button variant="ghost" className="size-11 p-0" aria-label={t('Share {0}', name)} onClick={() => void shareLink(path, t('{0} on wegotcha', name))}>
      <Share2 className="size-5" aria-hidden="true" />
    </Button>
  )
}

/** The heart on a store, service or stay page. Hidden until the saved list is known, so it never shows the wrong state. */
export function SaveButton({ kind, id, name }: { kind: BusinessKind; id: number; name: string }) {
  const { data, mutate } = useFavorites()
  const [busy, setBusy] = useState(false)
  if (!data) return null
  const saved = data.some((f) => f.kind === kind && f.id === id)

  async function toggle() {
    setBusy(true)
    try {
      await (saved ? api.favorites.remove(kind, id) : api.favorites.save(kind, id))
      await mutate()
    } catch (cause) {
      toast.error(saved ? t('Could not remove it') : t('Could not save it'), { description: cause instanceof Error ? cause.message : t('Please try again.') })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button variant="ghost" className="size-11 p-0" disabled={busy} aria-pressed={saved} aria-label={saved ? t('Remove {0} from Saved places', name) : t('Save {0}', name)} onClick={() => void toggle()}>
      <Heart className={cn('size-5', saved && 'fill-destructive text-destructive')} aria-hidden="true" />
    </Button>
  )
}
