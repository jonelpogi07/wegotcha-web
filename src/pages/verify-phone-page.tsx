import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useSWRConfig } from 'swr'
import { PageHeader } from '@/components/layout/app-shell'
import { PhoneForm } from '@/components/phone-gate'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { usePhoneCheck } from '@/hooks/use-api'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { api } from '@/services/api'
import type { PhoneCheckDTO } from '@/types'

/** Profile → Verify my number: ask for a code, wait for the text, type it. */
export function VerifyPhonePage() {
  const { data, error, isLoading, mutate } = usePhoneCheck()
  const { mutate: mutateAll } = useSWRConfig()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)
  useDocumentTitle('Verify your number')

  const showNumberForm = data && data.status !== 'VERIFIED' && (editing || !data.phone)

  async function run(action: () => Promise<PhoneCheckDTO>) {
    setBusy(true)
    try {
      const next = await action()
      await mutate(next, { revalidate: false })
      setCode('')
      if (next.status === 'VERIFIED') void mutateAll((key) => Array.isArray(key) && key[0] === '/users/me')
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Please try again.')
      await mutate()
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Verify your number" backTo="/profile" />
      <main className="flex-1 space-y-4 px-4 py-4">
        {isLoading ? <div role="status" className="flex justify-center py-12"><Loader2 className="size-6 animate-spin" aria-hidden="true" /><span className="sr-only">Loading</span></div> : null}
        {error && !data ? <Button onClick={() => void mutate()}>Could not load. Try again</Button> : null}
        {showNumberForm ? (
          <PhoneForm
            initial={data.phone ?? ''} note="We only share it with the other person in your order, booking or gig."
            onSaved={(check) => {
              setEditing(false)
              setCode('')
              void mutate(check, { revalidate: false })
            }}
          />
        ) : null}
        {data && !showNumberForm ? (
          <div role="status" className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-4">
            <p className="text-sm font-bold">
              {{ NONE: 'We will text you a 6-digit code', REQUESTED: 'Your code is on its way', SENT: 'Check your text messages', VERIFIED: 'Your number is verified' }[data.status]}
            </p>
            <p className="text-sm text-muted-foreground">
              {{
                NONE: `It goes to ${data.phone}. A person sends it, so it can take a few hours.`,
                REQUESTED: `We will text ${data.phone} and alert you here. You can keep using wegotcha.`,
                SENT: `We sent a code to ${data.phone}. It works for 24 hours.`,
                VERIFIED: 'Other people now see the verified badge on your profile.',
              }[data.status]}
            </p>
          </div>
        ) : null}
        {data?.status === 'NONE' && !showNumberForm ? (
          <Button className="h-11 w-full font-bold" disabled={busy} onClick={() => void run(() => api.phoneCheck.request())}>Send me a code</Button>
        ) : null}
        {data?.status === 'SENT' && !showNumberForm ? (
          <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); void run(() => api.phoneCheck.confirm(code)) }}>
            <Label htmlFor="phone-code">6-digit code</Label>
            <Input id="phone-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" className="h-12 text-center text-xl tracking-widest" />
            <p className="text-xs text-muted-foreground">Never share this code. wegotcha will not call to ask for it.</p>
            <Button type="submit" className="h-11 w-full font-bold" disabled={busy || code.length !== 6}>Verify</Button>
            <Button type="button" variant="ghost" disabled={busy} onClick={() => void run(() => api.phoneCheck.request())}>I did not get it. Send a new code</Button>
          </form>
        ) : null}
        {data && data.status !== 'VERIFIED' && data.phone ? (
          <Button variant="ghost" className="h-11 w-full" disabled={busy} onClick={() => setEditing(!editing)}>
            {editing ? 'Keep my number' : 'Wrong number? Change it'}
          </Button>
        ) : null}
      </main>
    </>
  )
}
