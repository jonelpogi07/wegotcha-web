import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { DatePicker } from '@/components/ui/date-picker'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { usePromoCodes } from '@/hooks/use-admin-api'
import { api } from '@/services/api'
import { EmptyState, Loading, Pagination, StatusPill } from './admin-shared'

const EMPTY = { code: '', coins: '', maxUses: '', lastDay: '' }

/** Codes the admin gives out. A person needs an approved ID and can use each one once. */
export function AdminPromosTab() {
  const [page, setPage] = useState(0)
  const [form, setForm] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const { data, error, isLoading, mutate } = usePromoCodes(page)
  const most = Number(form.coins) * Number(form.maxUses)
  const ready = /^[A-Z0-9]{4,20}$/.test(form.code) && most > 0

  async function run(call: () => Promise<unknown>, done: string) {
    setBusy(true)
    try {
      await call()
      toast.success(done)
      await mutate()
      return true
    } catch (cause) {
      toast.error('Could not save it', { description: cause instanceof Error ? cause.message : 'Please try again.' })
      return false
    } finally {
      setBusy(false)
    }
  }

  async function create(event: React.FormEvent) {
    event.preventDefault()
    if (!ready || busy) return
    const req = { code: form.code, coins: Number(form.coins), maxUses: Number(form.maxUses), lastDay: form.lastDay || null }
    if (await run(() => api.admin.createPromoCode(req), 'Promo code is on')) setForm(EMPTY)
  }

  const number = (key: 'coins' | 'maxUses', label: string) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`promo-${key}`}>{label}</Label>
      <Input id={`promo-${key}`} inputMode="numeric" className="h-11" value={form[key]} onChange={(event) => setForm((now) => ({ ...now, [key]: event.target.value.replace(/\D/g, '').slice(0, 6) }))} />
    </div>
  )

  return (
    <div className="flex flex-col gap-4 p-4">
      <form onSubmit={(event) => void create(event)} className="flex max-w-3xl flex-col gap-4 rounded-2xl border border-border bg-card p-4">
        <h2 className="font-bold">New promo code</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="promo-code">Code</Label>
            <Input id="promo-code" className="h-11" value={form.code} placeholder="FIESTA2026" autoComplete="off" maxLength={20} onChange={(event) => setForm((now) => ({ ...now, code: event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') }))} />
            <p className="text-xs text-muted-foreground">4 to 20 letters and numbers.</p>
          </div>
          {number('coins', 'GigCoins each person gets')}
          {number('maxUses', 'How many people can use it')}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="promo-last-day">Last day (optional)</Label>
            <DatePicker id="promo-last-day" value={form.lastDay} placeholder="No end date" className="h-11" onChange={(lastDay) => setForm((now) => ({ ...now, lastDay }))} />
          </div>
        </div>
        {most > 0 ? <p className="text-sm text-muted-foreground">You can give away up to {most.toLocaleString()} GigCoins.</p> : null}
        <Button type="submit" className="h-11 w-fit" disabled={!ready || busy}>Create code</Button>
      </form>
      {isLoading ? <Loading label="Loading promo codes" /> : null}
      {error && !data ? <Button variant="outline" className="h-11 w-fit" onClick={() => void mutate()}>Could not load. Try again</Button> : null}
      {data?.content.length === 0 ? <EmptyState title="No promo codes yet" body="Create one above, then post it where people can see it." /> : null}
      <ul className="flex max-w-3xl flex-col gap-3">
        {data?.content.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
            <div className="min-w-0">
              <p className="font-bold break-all">{p.code}</p>
              <p className="text-sm text-muted-foreground">{p.coins} GigCoins, used by {p.used} of {p.maxUses}{p.lastDay ? `, until ${p.lastDay}` : ''}</p>
            </div>
            <div className="flex items-center gap-2">
              <StatusPill label={p.active ? 'On' : 'Off'} tone={p.active ? 'green' : 'gray'} />
              <Button variant="outline" className="h-11" disabled={busy} onClick={() => void run(() => api.admin.switchPromoCode(p.id, !p.active), p.active ? 'Promo code is off' : 'Promo code is on')}>{p.active ? 'Turn off' : 'Turn on'}</Button>
            </div>
          </li>
        ))}
      </ul>
      {data ? <Pagination page={page} totalPages={data.totalPages} totalElements={data.totalElements} onPageChange={setPage} /> : null}
    </div>
  )
}
