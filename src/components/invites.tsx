import { t } from '@/lib/t'
import { useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { BrandLoader } from '@/components/brand-loader'
import { shareLink } from '@/components/listing-actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useInvites, useRefreshAll } from '@/hooks/use-api'
import { invitePath, inviteReward, inviteText, readInviteCode } from '@/lib/invite'
import { api } from '@/services/api'
import { done } from '@/lib/done'
import { BusyIcon } from '@/components/done'

const KEPT = 'wegotcha-invite'

/** /invite/CODE from a friend. The code waits here while the person signs up. */
export function InviteLink() {
  const code = readInviteCode(useParams().code)
  if (code) localStorage.setItem(KEPT, code)
  return <Navigate to="/profile/invite" replace />
}

/** Profile > Invites and promo codes. */
export function Invites() {
  const { data, error, mutate } = useInvites()
  const refreshAll = useRefreshAll()
  const [code, setCode] = useState(() => localStorage.getItem(KEPT) ?? '')
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)

  async function send(event: React.FormEvent) {
    event.preventDefault()
    if (sending || !code.trim()) return
    setSending(true)
    setResult(null)
    try {
      await done(t('Code accepted'), { description: (await api.invites.enter(code.trim())).message })
      setCode('')
      localStorage.removeItem(KEPT)
      void refreshAll()
    } catch (cause) {
      setResult({ ok: false, text: cause instanceof Error ? cause.message : t('Please try again.') })
    } finally {
      setSending(false)
    }
  }

  if (!data) {
    if (!error) return <BrandLoader />
    return (
      <>
        <p className="text-sm text-muted-foreground">{t('Could not load this page.')}</p>
        <Button variant="outline" className="h-11 w-fit" onClick={() => void mutate()}>{t('Try again')}</Button>
      </>
    )
  }
  return (
    <>
      {data.on ? (
        <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
          <h2 className="font-bold">{t('Invite a friend')}</h2>
          <p className="text-sm text-muted-foreground">{t('{0} after both your IDs are approved and your friend finishes a first order, gig or stay with someone else.', inviteReward(data.inviterCoins, data.friendCoins))}</p>
          <p className="rounded-xl bg-secondary py-3 text-center text-2xl font-extrabold tracking-widest">{data.code}</p>
          <Button className="h-12 font-bold" onClick={() => void shareLink(invitePath(data.code), t('Join me on wegotcha'), inviteText(data.code))}>{t('Share my code')}</Button>
          <p className="text-sm text-muted-foreground">{t('{0} joined, {1} finished. You earned {2} GigCoins.', data.joined, data.finished, data.earned)}</p>
        </section>
      ) : null}
      <form onSubmit={(event) => void send(event)} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
        <Label htmlFor="invite-code">{t('Do you have a code?')}</Label>
        <Input id="invite-code" value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} maxLength={40} autoComplete="off" autoCapitalize="characters" placeholder={t('From a friend or a promo')} className="h-12" />
        <Button type="submit" variant="outline" className="h-12 font-bold" disabled={sending || !code.trim()}>{sending ? <BusyIcon /> : null}{sending ? t('Checking...') : t('Use code')}</Button>
        {result ? <p role={result.ok ? 'status' : 'alert'} className={result.ok ? 'text-sm font-semibold' : 'text-sm font-semibold text-destructive'}>{result.text}</p> : null}
      </form>
    </>
  )
}
