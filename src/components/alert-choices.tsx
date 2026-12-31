import { t } from '@/lib/t'
import useSWR from 'swr'
import { toast } from 'sonner'
import { ToggleSwitch } from '@/components/ui/toggle-switch'
import { useAuth } from '@/lib/auth'
import { PUSH_CATEGORIES, type CategoryId } from '@/lib/push-categories'
import { api } from '@/services/api'

/** Which alerts to get. The choice is the account's, so it also counts in the phone app. */
export function AlertChoices() {
  const { user } = useAuth()
  const wanted = user != null && user.role !== 'ADMIN'
  const { data, error, mutate } = useSWR(wanted ? '/push/mutes' : null, () => api.push.getMutes())
  const muted = data?.muted ?? []

  async function set(id: CategoryId, on: boolean) {
    const change = (list: CategoryId[]) => ({ muted: on ? list.filter((m) => m !== id) : [...list.filter((m) => m !== id), id] })
    try {
      await mutate(
        async (current) => {
          await api.push.setMute(id, !on)
          return change(current?.muted ?? muted)
        },
        { optimisticData: (current) => change(current?.muted ?? muted), rollbackOnError: true, revalidate: false },
      )
    } catch {
      toast.error(t('Couldn\'t save. Try again.'))
    }
  }

  if (!wanted) return null
  return (
    <div role="group" aria-labelledby="alert-choices" className="flex flex-col border-t border-border pt-3">
      <p id="alert-choices" className="text-sm font-medium">{t('Alerts you want')}</p>
      <p className="text-xs text-muted-foreground">{t('Your choice counts for the website and the phone app.')}</p>
      {error && !data ? <p role="alert" className="mt-2 text-xs text-destructive">{t('Could not load your choices.')}</p> : null}
      {PUSH_CATEGORIES.map((category) => (
        <div key={category.id} className="flex min-h-11 items-center justify-between gap-4">
          <span id={`alert-${category.id}`} className="text-sm">{category.name}</span>
          <ToggleSwitch checked={!muted.includes(category.id)} onChange={(on) => void set(category.id, on)} disabled={!data} aria-labelledby={`alert-${category.id}`} />
        </div>
      ))}
    </div>
  )
}
