import { t } from '@/lib/t'
import { useEffect, useState } from 'react'
import { Loader2, UserX } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/user-avatar'
import { api } from '@/services/api'
import type { UserSummaryDTO } from '@/types'
import { done } from '@/lib/done'
import { BusyIcon, FadeRow } from '@/components/done'

/** The signed-in user's block list, with unblock. */
export function BlockedUsersList() {
  const [users, setUsers] = useState<UserSummaryDTO[] | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)

  useEffect(() => {
    let alive = true
    api.blocks
      .list()
      .then((list) => {
        if (alive) setUsers(list)
      })
      .catch(() => {
        if (alive) setUsers([])
      })
    return () => {
      alive = false
    }
  }, [])

  async function unblock(id: number) {
    setBusyId(id)
    try {
      await api.blocks.unblock(id)
      await done(t('User unblocked'), { gone: true, row: `blocked-${id}` })
      // Let the row fade before it leaves the list.
      setTimeout(() => setUsers((current) => (current ?? []).filter((u) => u.id !== id)), 260)
    } catch (e) {
      toast.error(t('Could not unblock'), { description: e instanceof Error ? e.message : undefined })
    } finally {
      setBusyId(null)
    }
  }

  if (users === null) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        {t('Loading blocked users…')}
      </p>
    )
  }

  if (users.length === 0) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <UserX className="size-4" aria-hidden="true" />
        {t('You have not blocked anyone.')}
      </p>
    )
  }

  return (
    <ul className="flex flex-col divide-y divide-border">
      {users.map((u) => (
        <FadeRow key={u.id} id={`blocked-${u.id}`} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
          <UserAvatar user={u} className="size-8 text-xs" />
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">{u.fullName || t('User')}</span>
          <Button
            type="button"
            variant="outline"
            className="h-8 shrink-0 px-3 text-xs"
            onClick={() => unblock(u.id)}
            disabled={busyId === u.id}
          >
            {busyId === u.id ? <BusyIcon /> : null}
            {t('Unblock')}
          </Button>
        </FadeRow>
      ))}
    </ul>
  )
}
