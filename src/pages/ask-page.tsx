import { t } from '@/lib/t'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Loader2, Send } from 'lucide-react'
import { PageHeader } from '@/components/layout/app-shell'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/lib/auth'
import { HELP_FAQ } from '@/lib/help-faq'
import { matchHelp } from '@/lib/help-match'
import { SUPPORT_EMAIL } from '@/lib/legal'
import { cn } from '@/lib/utils'
import { matchHelpTopics, messageSupport } from '@/services/api'

const topic = (id: string) => HELP_FAQ.find((t) => t.id === id)
const STARTERS = ['top-up', 'verify-id', 'track-order', 'start-earning']

/** `ids`: the first is the answer when `sure`, otherwise all are offered as choices. */
type Entry =
  | { from: 'me'; text: string }
  | { from: 'note'; text: string }
  | { from: 'help'; question: string; ids: string[]; sure: boolean }

/** Ask wegotcha: finds the Help answer for a typed question. AI only picks the topic, it never writes the answer. */
export function AskPage() {
  const { user } = useAuth()
  const canMessage = Boolean(user) && user?.role !== 'ADMIN'
  const [entries, setEntries] = useState<Entry[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [toSupport, setToSupport] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const add = (...more: Entry[]) => setEntries((now) => [...now, ...more])

  useEffect(() => {
    if (entries.length) end.current?.scrollIntoView({ block: 'end' })
  }, [entries, busy])

  async function ask(question: string) {
    add({ from: 'me', text: question })
    const guess = matchHelp(question)
    if (guess.sure) return add({ from: 'help', question, ids: guess.topics.slice(0, 1), sure: true })
    let picked: string[] = []
    if (user) {
      setBusy(true)
      // A failed or slow lookup is fine: the guesses below still help.
      picked = (await matchHelpTopics(question).catch(() => [])).filter(topic)
      setBusy(false)
    }
    add({ from: 'help', question, ids: picked.length ? picked : guess.topics, sure: picked.length > 0 })
  }

  async function send(message: string) {
    setBusy(true)
    setError(null)
    try {
      await messageSupport(message)
      add({ from: 'me', text: message }, { from: 'note', text: t('Sent. An admin will answer by email.') })
      setToSupport(false)
      setText('')
    } catch (e) {
      setError(e instanceof Error ? e.message : t('Could not send your message. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const typed = text.trim()
    if (!typed || busy) return
    if (toSupport) return void send(typed)
    setText('')
    void ask(typed)
  }

  function startSupport(question: string) {
    setToSupport(true)
    setText(question)
    input.current?.focus()
  }

  return (
    <>
      <PageHeader title={t('Ask wegotcha')} backTo="/help" />
      <div className="flex min-h-0 flex-1 flex-col">
        <div role="log" aria-label={t('Questions and answers')} className="no-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">
          <Bubble>
            <p>{t('Hi! Type a question in English or Tagalog. I answer from the wegotcha Help page.')}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t('Do not type passwords, codes or GCash details. An AI service may sort your question.')}</p>
            {entries.length === 0 ? <Choices ids={STARTERS} onPick={(id) => add({ from: 'me', text: topic(id)!.question }, { from: 'help', question: topic(id)!.question, ids: [id], sure: true })} /> : null}
          </Bubble>
          {entries.map((entry, i) =>
            entry.from === 'me' ? (
              <p key={i} className="max-w-[85%] self-end rounded-2xl rounded-br-md bg-primary px-3.5 py-2.5 text-sm break-words text-primary-foreground">{entry.text}</p>
            ) : entry.from === 'note' ? (
              <Bubble key={i}><p>{entry.text}</p></Bubble>
            ) : (
              <Bubble key={i}>
                <Reply entry={entry} onPick={(id) => add({ from: 'me', text: topic(id)!.question }, { from: 'help', question: entry.question, ids: [id], sure: true })} />
                {canMessage ? (
                  <button type="button" onClick={() => startSupport(entry.question)} className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold underline">{t('Message support')}</button>
                ) : (
                  <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(t('Help with wegotcha'))}`} className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold underline">{t('Email support')}</a>
                )}
              </Bubble>
            ),
          )}
          {busy && !toSupport ? <Bubble><p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" aria-hidden="true" />{t('Looking for the answer…')}</p></Bubble> : null}
          <div ref={end} />
        </div>
        <form onSubmit={submit} className="shrink-0 border-t border-border bg-card px-3 py-3">
          {toSupport ? (
            <div className="mb-2 flex items-center justify-between gap-3 px-1 text-xs text-muted-foreground">
              <span>{t('Tell support what happened. An admin answers by email.')}</span>
              <button type="button" className="min-h-8 font-semibold text-foreground underline" onClick={() => { setToSupport(false); setText(''); setError(null) }}>{t('Cancel')}</button>
            </div>
          ) : null}
          {error ? <p role="alert" className="mb-2 px-1 text-xs text-destructive">{error}</p> : null}
          <div className="flex items-center gap-2">
            <Input
              ref={input}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={500}
              placeholder={toSupport ? t('Your message to support') : t('Type your question')}
              aria-label={toSupport ? t('Your message to support') : t('Your question')}
              autoComplete="off"
              className="h-11 flex-1 rounded-full border-transparent bg-secondary px-4 text-base focus-visible:border-ring"
            />
            <Button type="submit" size="icon-lg" className="size-11 shrink-0 rounded-full" disabled={busy || !text.trim()} aria-label={toSupport ? t('Send to support') : t('Ask')}>
              <Send aria-hidden="true" />
            </Button>
          </div>
        </form>
      </div>
    </>
  )
}

function Bubble({ children }: { children: React.ReactNode }) {
  return <div className="max-w-[92%] self-start rounded-2xl rounded-bl-md border border-border bg-card px-3.5 py-2.5 text-sm leading-relaxed">{children}</div>
}

function Reply({ entry, onPick }: { entry: Extract<Entry, { from: 'help' }>; onPick: (id: string) => void }) {
  const answer = entry.sure ? topic(entry.ids[0]) : undefined
  if (answer) {
    return (
      <>
        <p className="font-semibold">{answer.question}</p>
        <p className="mt-1">{answer.answer}</p>
        {answer.link ? <Link to={answer.link.to} className={cn(buttonVariants({ variant: 'outline' }), 'mt-2 h-11 w-full')}>{answer.link.label}</Link> : null}
        {entry.ids.length > 1 ? <Choices ids={entry.ids.slice(1)} onPick={onPick} /> : null}
      </>
    )
  }
  if (entry.ids.length === 0) return <p>{t('Sorry, I do not know that one. Try other words, or send your question to support.')}</p>
  return (
    <>
      <p>{t('Is it one of these?')}</p>
      <Choices ids={entry.ids} onPick={onPick} />
    </>
  )
}

function Choices({ ids, onPick }: { ids: string[]; onPick: (id: string) => void }) {
  return (
    <div className="mt-2 flex flex-col gap-2">
      {ids.map((id) => (
        <button key={id} type="button" onClick={() => onPick(id)} className="min-h-11 rounded-xl border border-border bg-background px-3 py-2 text-left text-sm font-semibold hover:bg-secondary">
          {topic(id)?.question}
        </button>
      ))}
    </div>
  )
}
