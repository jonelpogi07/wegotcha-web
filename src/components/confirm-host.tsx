import { t } from '@/lib/t'
import { useEffect, useState } from 'react'
import { ConfirmDialog } from '@/components/confirm-dialog'

type Ask = { title: string; answer: (yes: boolean) => void }

let show: ((ask: Ask) => void) | null = null

/** Asks before deleting something, in our own design instead of the browser's box. */
export const confirmDelete = (title: string) =>
  new Promise<boolean>((answer) => (show ? show({ title, answer }) : answer(false)))

/** Mounted once, beside the app. */
export function ConfirmHost() {
  const [ask, setAsk] = useState<Ask | null>(null)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    show = (next) => {
      setAsk(next)
      setOpen(true)
    }
    return () => {
      show = null
    }
  }, [])
  const finish = (yes: boolean) => {
    setOpen(false)
    ask?.answer(yes)
  }
  return <ConfirmDialog open={open} onOpenChange={(next) => !next && finish(false)} title={ask?.title ?? ''} confirmLabel={t('Delete')} intent="destructive" onConfirm={() => finish(true)} />
}
