import { useState } from 'react'
import { t } from '@/lib/t'
import { useLocation, useNavigate } from 'react-router'
import { useSWRConfig } from 'swr'
import { Bookmark, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useFavorites } from '@/hooks/use-api'
import { loginHref } from '@/components/require-auth'
import { useAuth } from '@/lib/auth'
import { isSaved, toggleSaved } from '@/lib/saved'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'
import type { SavedKind } from '@/types'
import { hideMessage, say } from '@/lib/done'

/** The phone's own share list, or a copied link where the browser has none. */
export async function shareLink(path: string, title: string, text?: string) {
  const url = window.location.origin + path
  try {
    if (navigator.share) await navigator.share({ title, text, url })
    else {
      await navigator.clipboard.writeText(text ? `${text} ${url}` : url)
      say(t('Link copied'))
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

/** Taps go out one at a time, so a quick save and remove reach the server in that order. */
let lastTap: Promise<unknown> = Promise.resolve()

/**
 * The bookmark on a card or a page. Hidden on the viewer's own things, and until the saved list is known, so it never
 * shows the wrong state. Works inside a card that is itself a link.
 */
export function SaveButton({ kind, id, name, ownerId, className }: { kind: SavedKind; id: number; name: string; ownerId?: number; className?: string }) {
  const { user, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const { mutate: refresh } = useSWRConfig()
  const { data, mutate } = useFavorites()
  const [tapped, setTapped] = useState(false)
  if (isAuthenticated && (!data || user?.role === 'ADMIN' || user?.id === ownerId)) return null
  const saved = isSaved(data, kind, id)

  async function toggle(next = !saved) {
    if (!isAuthenticated) return void navigate(loginHref(pathname + search))
    const request = lastTap.then(() => (next ? api.favorites.save(kind, id) : api.favorites.remove(kind, id)))
    lastTap = request.catch(() => {})
    if (next) say(t('Saved'), { action: { label: t('See all'), onPress: () => navigate('/profile/saved') } })
    else say(t('Removed from Saved'), { gone: true, action: { label: t('Undo'), onPress: () => void toggle(true) } })
    try {
      await mutate(request.then(() => undefined), {
        optimisticData: (_, shown) => toggleSaved(shown ?? [], kind, id, name),
        populateCache: false,
        rollbackOnError: true,
      })
      // Lists already loaded with the Saved filter are now out of date.
      void refresh((key) => Array.isArray(key) && (key[1] as { saved?: boolean } | undefined)?.saved === true)
    } catch (cause) {
      hideMessage()
      void mutate()
      toast.error(!next ? t('Could not remove it') : t('Could not save it'), { description: cause instanceof Error ? cause.message : t('Please try again.') })
    }
  }

  return (
    <Button
      type="button"
      variant="ghost"
      className={cn('size-11 p-0', className)}
      aria-pressed={saved}
      aria-label={saved ? t('Remove {0} from Saved', name) : t('Save {0}', name)}
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
        setTapped(true)
        void toggle()
      }}
    >
      <Bookmark key={String(saved)} className={cn('size-5', tapped && 'done-pop', saved && 'fill-[var(--accent-ink)] text-[var(--accent-ink)]')} aria-hidden="true" />
    </Button>
  )
}

/** Where the bookmark sits on a photo. */
export const SAVE_ON_PHOTO = 'absolute top-2 right-2 bg-background/90 text-foreground shadow-card hover:bg-background dark:hover:bg-background'
