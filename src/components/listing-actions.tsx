import { useState } from 'react'
import { Heart } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useFavorites } from '@/hooks/use-api'
import type { BusinessKind } from '@/lib/staff'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'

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
      toast.error(saved ? 'Could not remove it' : 'Could not save it', { description: cause instanceof Error ? cause.message : 'Please try again.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button variant="ghost" className="size-11 p-0" disabled={busy} aria-pressed={saved} aria-label={saved ? `Remove ${name} from Saved places` : `Save ${name}`} onClick={() => void toggle()}>
      <Heart className={cn('size-5', saved && 'fill-destructive text-destructive')} aria-hidden="true" />
    </Button>
  )
}
