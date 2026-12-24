import { useState } from 'react'
import { Copy, MessageSquare } from 'lucide-react'
import { toast } from 'sonner'
import { useSWRConfig } from 'swr'
import { Button, buttonVariants } from '@/components/ui/button'
import { usePhoneChecks } from '@/hooks/use-admin-api'
import { timeAgo } from '@/lib/format'
import { api } from '@/services/api'
import type { AdminPhoneCheckDTO } from '@/types'
import { EmptyState, Loading, StatusPill } from './admin-shared'

const message = (code: string) => `${code} is your wegotcha code. Do not share it.`

/** The admin texts each code from their own phone, then marks it as sent. */
export function AdminPhonesTab() {
  const { mutate: refreshCount } = useSWRConfig()
  const { data, error, isLoading, mutate } = usePhoneChecks()
  const [saving, setSaving] = useState<number | null>(null)

  async function copy(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(`${what} copied`)
    } catch {
      toast.error('Could not copy. Select the text and copy it by hand.')
    }
  }

  async function markSent(item: AdminPhoneCheckDTO) {
    setSaving(item.id)
    try {
      await api.admin.markPhoneCodeSent(item.id)
      toast.success('Marked as sent', { description: 'They can type the code now.' })
    } catch (cause) {
      toast.error('Could not mark it as sent', { description: cause instanceof Error ? cause.message : 'Please try again.' })
    } finally {
      setSaving(null)
      await mutate()
      void refreshCount('/admin/overview')
    }
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <p className="text-sm text-muted-foreground">Text the code from your phone, then tap Mark as sent. The code works for 24 hours after that.</p>
      {isLoading ? <Loading label="Loading phone numbers" /> : null}
      {error && !data ? <Button variant="outline" className="w-fit" onClick={() => void mutate()}>Could not load. Try again</Button> : null}
      {data?.length === 0 ? <EmptyState title="No codes to send" body="People who ask to verify their number show up here." /> : null}
      <ul className="flex flex-col gap-4">
        {data?.map((item) => (
          <li key={item.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-semibold">{item.userName}</p>
                <p className="text-xs text-muted-foreground">User #{item.userId} · asked {timeAgo(item.createdAt)}</p>
              </div>
              <StatusPill label={item.sentAt ? 'Sent' : 'To send'} tone={item.sentAt ? 'green' : 'amber'} />
            </div>
            <p className="text-lg font-bold">{item.phone}</p>
            <p className="rounded-xl bg-secondary p-3 text-sm">{message(item.code)}</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => void copy(item.phone, 'Number')}><Copy aria-hidden="true" />Copy number</Button>
              <Button variant="outline" onClick={() => void copy(message(item.code), 'Message')}><Copy aria-hidden="true" />Copy message</Button>
              <a href={`sms:${item.phone}?body=${encodeURIComponent(message(item.code))}`} data-slot="button" className={buttonVariants({ variant: 'outline' })}>
                <MessageSquare aria-hidden="true" />Open text message
              </a>
              {item.sentAt ? null : <Button className="font-bold" disabled={saving === item.id} onClick={() => void markSent(item)}>Mark as sent</Button>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
