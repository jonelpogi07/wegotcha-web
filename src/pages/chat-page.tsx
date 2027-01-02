import { t } from '@/lib/t'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { BrandLoader } from '@/components/brand-loader'
import { useGoBack } from '@/hooks/use-go-back'
import { useSWRConfig } from 'swr'
import { toast } from 'sonner'
import { ArrowLeft, AlertCircle, Flag, ImagePlus, Loader2, MessageCircle, Send, ShieldAlert, ShieldCheck, UserRound, X } from 'lucide-react'
import { ChatAboutBar } from '@/components/chat-about-bar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal'
import { ChatPhoto, FileImage } from '@/components/chat-photo'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { RequireAuth } from '@/components/require-auth'
import { MoreMenu } from '@/components/more-menu'
import { UserAvatar } from '@/components/user-avatar'
import { AppealModal } from '@/components/appeal-modal'
import { CHAT_THREADS_KEY, useChatMessages, useChatThread, useChatThreads, useCrossTabRevalidation, useRefreshAll } from '@/hooks/use-api'
import { canChat, isDeliveryThread, isOrderThread, isStayThread as isStayThreadId } from '@/lib/application-access'
import { useAuth } from '@/lib/auth'
import { chatAbout } from '@/lib/chat-about'
import { canReportChat, chatReportReasons, photoErrorText, photoFailure, photoState } from '@/lib/chat-photo'
import { mergeChat } from '@/lib/chat-poll'
import { toChatImage } from '@/lib/image'
import { parseManilaDateTime } from '@/lib/date-time'
import { activeLabel, formatClock, formatDayLabel } from '@/lib/format'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'
import { ApiError } from '@/services/token'
import type { AppealStatus, ChatMessageDTO, ChatThreadDTO } from '@/types'
import { done } from '@/lib/done'
import { BusyIcon } from '@/components/done'

const LOOKUP_TIMEOUT_MS = 10_000
const CLOSED_NOTE = t('This conversation closed 6 hours after it ended.')

export function ChatPage() {
  const { threadId } = useParams()
  return (
    <RequireAuth title={t('Log in to chat')}>
      {/* Keyed, so a photo still uploading never shows up in another chat. */}
      <ChatConversation key={threadId} />
    </RequireAuth>
  )
}

interface PendingPhoto {
  key: string
  file: File
  failed: boolean
}

function ChatConversation() {
  const { threadId: raw } = useParams()
  const navigate = useNavigate()
  const goBack = useGoBack('/messages')
  const { user } = useAuth()
  const parsedId = Number(raw)
  const { data: threads, isLoading: threadsLoading, mutate: mutateThreads } = useChatThreads()
  const { data: single, isLoading: singleLoading, mutate: mutateSingle } = useChatThread(Number.isFinite(parsedId) ? parsedId : null)
  // Inbox entry first (live unread count); the single-thread fetch covers closed threads the list omits.
  const thread = threads?.find((t) => t.id === parsedId) ?? single ?? null
  const [closedByServer, setClosedByServer] = useState(false)
  const { data: messages, mutate, isLoading: messagesLoading } = useChatMessages(thread?.id ?? null)
  const [checking, setChecking] = useState(false)
  const [threadExists, setThreadExists] = useState<boolean | null>(null)
  const [lookupError, setLookupError] = useState<string | null>(null)
  const [retryKey, setRetryKey] = useState(0)
  const { mutate: globalMutate } = useSWRConfig()
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [appealOpen, setAppealOpen] = useState(false)
  const [appealReportId, setAppealReportId] = useState<number | null>(null)
  const [reportOpen, setReportOpen] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [dismissedSafetyNoticeKeys, setDismissedSafetyNoticeKeys] = useState<Set<string>>(() => new Set())
  const [picked, setPicked] = useState<File | null>(null)
  const [preparing, setPreparing] = useState(false)
  const [pending, setPending] = useState<PendingPhoto[]>([])
  const inFlight = useRef(new Set<string>())
  const photoButtonRef = useRef<HTMLButtonElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const count = messages?.length ?? 0
  const refreshAll = useRefreshAll()
  const appealedReportIds = useMemo(
    () => new Set((messages ?? []).filter((m) => m.type === 'appeal').map((m) => Number(messageData(m).reportId))),
    [messages],
  )

  const revalidateChat = useCallback(() => {
    void mutateThreads()
    if (thread?.id) void globalMutate(['/chat/threads/:id/messages', thread.id])
  }, [mutateThreads, globalMutate, thread?.id])
  useCrossTabRevalidation(revalidateChat)

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [count, pending.length, thread?.id])

  useEffect(() => {
    if (!Number.isFinite(parsedId)) {
      setThreadExists(false)
      setLookupError(t('Invalid conversation.'))
      return
    }
    if (thread) return
    if (threadsLoading || singleLoading) return

    let cancelled = false
    let settled = false

    const timer = setTimeout(() => {
      if (!cancelled && !settled && checking) {
        settled = true
        setChecking(false)
        setLookupError(t('The conversation is taking too long to load. Please try again.'))
      }
    }, LOOKUP_TIMEOUT_MS)

    ;(async () => {
      try {
        setChecking(true)
        setLookupError(null)
        void mutateThreads()
        await api.chat.messages(parsedId)
        if (!cancelled) {
          settled = true
          clearTimeout(timer)
          setThreadExists(true)
          setChecking(false)
        }
      } catch (err) {
        if (!cancelled) {
          settled = true
          clearTimeout(timer)
          setChecking(false)
          setThreadExists(false)
          setLookupError(err instanceof Error ? err.message : t('Could not load the conversation.'))
        }
      }
    })()

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [thread, threadsLoading, singleLoading, mutateThreads, parsedId, retryKey])

  useEffect(() => {
    if (threadExists === true && !thread) void mutateThreads()
  }, [threadExists, thread, mutateThreads])

  // Mark the open conversation as read so the unread badge clears.
  // Applies to both regular threads and System Notification threads (negative ids).
  useEffect(() => {
    if (!thread) return
    if (!messages?.length || thread.unreadCount <= 0) return
    const lastReadId = messages.reduce((max, m) => (m.id > max ? m.id : max), 0)
    if (lastReadId <= 0) return
    let cancelled = false
    // Optimistically clear the badge so it disappears immediately.
    void mutateThreads(
      (current: ChatThreadDTO[] | undefined) =>
        (current ?? []).map((t) => (t.id === thread.id ? { ...t, unreadCount: 0 } : t)),
      false,
    )
    void api.chat
      .markAsRead(thread.id, lastReadId)
      .then(() => {
        if (!cancelled) { void mutateThreads(); void mutateSingle() }
      })
      .catch(() => {
        if (!cancelled) { void mutateThreads(); void mutateSingle() }
      })
    return () => {
      cancelled = true
    }
  }, [thread, messages, mutateThreads, mutateSingle])

  const retry = () => {
    setLookupError(null)
    setThreadExists(null)
    setChecking(true)
    setRetryKey((k) => k + 1)
  }

  if ((threadsLoading && !threads) || (!thread && singleLoading)) {
    return (
      <div className="flex flex-1 items-center justify-center" role="status">
        <BrandLoader />
        <span className="sr-only">{t('Loading conversation')}</span>
      </div>
    )
  }

  if (!thread) {
    if (checking || threadExists === null) {
      return (
        <div className="flex flex-1 items-center justify-center" role="status">
          <BrandLoader />
          <span className="sr-only">{t('Loading conversation')}</span>
        </div>
      )
    }
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
        {lookupError ? (
          <>
            <p className="text-lg font-bold">{t('Could not load conversation')}</p>
            <p className="text-sm text-muted-foreground">{lookupError}</p>
            <div className="flex gap-2">
              <Button onClick={retry}>{t('Retry')}</Button>
              <Link to="/messages" className="text-sm font-semibold text-[var(--accent-ink)] underline-offset-4 hover:underline">
                {t('Back to inbox')}
              </Link>
            </div>
          </>
        ) : (
          <>
            <p className="text-lg font-bold">{t('Conversation not found')}</p>
            <p className="text-sm text-muted-foreground">{t('It may have been removed or is no longer available.')}</p>
            <Link to="/messages" className="text-sm font-semibold text-[var(--accent-ink)] underline-offset-4 hover:underline">
              {t('Back to inbox')}
            </Link>
          </>
        )}
      </div>
    )
  }

  const isClosed = !!thread.closedAt || closedByServer
  const firstName = (thread.otherUser.fullName ?? '').split(' ')[0]

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!thread || !draft.trim() || sending) return
    setSending(true)
    try {
      const message = await api.chat.send(thread.id, { body: draft })
      await mutate((list) => [...(list ?? []), message], { revalidate: true })
      setDraft('')
      void globalMutate(CHAT_THREADS_KEY)
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setClosedByServer(true)
        toast.error(err.message || CLOSED_NOTE)
        return
      }
      toast.error(t('Could not send message'), {
        description: err instanceof Error ? err.message : t('Check your connection and try again.'),
      })
    } finally {
      setSending(false)
    }
  }

  async function pickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // so the same photo can be picked again
    if (!file) return
    setPreparing(true)
    try {
      setPicked(await toChatImage(file))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('Please try again.'))
    } finally {
      setPreparing(false)
    }
  }

  function closePreview() {
    setPicked(null)
    photoButtonRef.current?.focus()
  }

  async function sendPhoto({ key, file }: PendingPhoto) {
    if (!thread || inFlight.current.has(key)) return
    inFlight.current.add(key)
    const drop = (list: PendingPhoto[]) => list.filter((p) => p.key !== key)
    setPending((list) => [...drop(list), { key, file, failed: false }])
    try {
      const message = await api.chat.sendPhoto(thread.id, file, key)
      // By id: after a lost answer the poll may have brought this message already.
      void mutate((list) => mergeChat(list ?? [], [message]), { revalidate: true })
      setPending(drop)
      void globalMutate(CHAT_THREADS_KEY)
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0
      const text = err instanceof Error ? photoErrorText(err.message) : ''
      const failure = photoFailure(status)
      if (failure === 'closed') {
        setClosedByServer(true)
        setPending([])
        toast.error(text || CLOSED_NOTE)
      } else if (failure === 'limit') {
        setPending(drop)
        toast.error(text)
      } else {
        setPending((list) => list.map((p) => (p.key === key ? { ...p, failed: true } : p)))
        // A refusal will not fix itself on retry, so say why.
        if (status === 400 || status === 403) toast.error(text)
      }
    } finally {
      inFlight.current.delete(key)
    }
  }

  async function submitQuickReport(reason: string, note: string) {
    if (!thread || reporting) return
    setReporting(true)
    try {
      await api.chat.report(thread.id, { reason, note: note || undefined })
      await done(t('Report submitted'), {
        description: t('Thank you. Our team will review the conversation.'),
      })
      setReportOpen(false)
    } catch (err) {
      toast.error(t('Could not submit report'), {
        description: err instanceof Error ? err.message : t('Please try again.'),
      })
    } finally {
      setReporting(false)
    }
  }

  function handleReportAppeal(reportId: number) {
    setAppealReportId(reportId)
    setAppealOpen(true)
  }

  // Stay threads use ids at or below -2_000_000_000 and stay open for both sides.
  const isStayThread = isStayThreadId(thread.id)
  const isLocked = isStayThread ? false : !canChat(thread.applicationStatus)
  const isSystemThread = thread.id < 0 && !isStayThread
  const canQuickReport = canReportChat({ threadId: thread.id, asStaff: thread.asStaff, otherId: thread.otherUser.id, me: user?.id })
  // A store or stay chat is with the business, not with the person who answers it.
  const hasProfile = !isSystemThread && thread.otherUser.id !== user?.id && (!isStayThread || isDeliveryThread(thread.id))
  const verified = thread.otherUser.idVerified ? t('ID verified') : thread.otherUser.phoneVerified ? t('Phone verified') : null
  const active = activeLabel(thread.otherUser.activeMinutesAgo)
  const openProfile = () => void navigate(`/gigsters/${thread.otherUser.id}`)
  const isAccepted = isStayThread || thread.applicationStatus === 'ACCEPTED' || thread.jobStatus === 'IN_PROGRESS'
  const safetyNoticeKey = `${thread.id}:${isAccepted ? 'accepted' : 'before-acceptance'}`
  const isSafetyNoticeDismissed = dismissedSafetyNoticeKeys.has(safetyNoticeKey)

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="z-10 flex shrink-0 flex-col border-b border-border bg-background">
        <header className="flex h-16 shrink-0 items-center justify-between gap-2 px-2">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <Button variant="ghost" size="icon-lg" onClick={goBack}>
              <ArrowLeft aria-hidden="true" />
              <span className="sr-only">{t('Back')}</span>
            </Button>
            {isSystemThread ? (
              <>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-warning-soft text-warning-ink">
                  <AlertCircle className="size-5" aria-hidden="true" />
                </span>
                <p className="min-w-0 flex-1 truncate text-sm font-bold">
                  {thread.jobTitle ? t('Dispute · {0}', thread.jobTitle) : t('Dispute')}
                </p>
              </>
            ) : (
              <>
                <button type="button" disabled={!hasProfile} onClick={openProfile} aria-label={t('View the profile of {0}', thread.otherUser.fullName)} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                <UserAvatar user={thread.otherUser} className="size-9" ago={false} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{thread.otherUser.fullName?.trim() || t('System Notification')}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {verified ? <span className="font-semibold text-success-ink">✓ {verified}</span> : active ? null : t('wegotcha member')}
                    {verified && active ? ' · ' : null}
                    {active}
                  </p>
                </div>
                </button>
              </>
            )}
            <MoreMenu
              title={thread.otherUser.fullName?.trim() || t('Chat')}
              items={[
                ...(hasProfile ? [{ label: t('View profile'), icon: UserRound, onClick: openProfile }] : []),
                ...(canQuickReport ? [{ label: t('Report'), icon: Flag, onClick: () => setReportOpen(true) }] : []),
              ]}
            />
          </div>
        </header>

        {!isSystemThread && !isSafetyNoticeDismissed ? (
          <div
            role="note"
            aria-label={t('Safety and privacy notice')}
            className="mx-4 mb-3 rounded-2xl border border-warning-border bg-warning-soft px-3 py-2.5 text-xs text-foreground shadow-card"
          >
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-warning-ink" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="leading-relaxed">
                  {isStayThread
                    ? t('Keep {0} plans and changes in wegotcha, so there is a record if something goes wrong.', isOrderThread(thread.id) ? t('order') : t('stay'))
                    : isAccepted
                    ? t('Gig accepted — verified contact details are now shared. Keep agreements and updates in wegotcha for dispute protection.')
                    : t('Safety tip: Keep chats here for now. Once a gig is accepted, wegotcha automatically shares your contact details with your match—any personal info shared before acceptance is at your own discretion.')}
                </p>
                {!isAccepted ? (
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    {t('Personal information you choose to share before acceptance is outside wegotcha\'s responsibility.')}
                  </p>
                ) : null}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t('Dismiss safety notice')}
                className="-mr-1 -mt-1 shrink-0 text-muted-foreground hover:text-foreground"
                onClick={() =>
                  setDismissedSafetyNoticeKeys((current) => new Set(current).add(safetyNoticeKey))
                }
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      <div ref={scrollRef} className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {isLocked && !isSystemThread ? (
          <div className="mb-4 rounded-xl border border-warning-border bg-warning-soft px-3 py-2 text-xs font-medium text-warning-ink">
            {thread.applicationStatus === 'INVITED'
              ? user?.id === thread.posterId
                ? t('Messaging opens once they accept.')
                : t('Open the gig below to accept or decline.')
              : user && user.id === thread.posterId
              ? t('Screen the applicants of this gig for free in Home → Gigs → Posted to message them.')
              : t('Waiting for the client to screen your application to unlock messaging.')}
          </div>
        ) : null}
        {messagesLoading && !messages ? (
          <div className="flex justify-center py-12" role="status">
            <BrandLoader />
            <span className="sr-only">{t('Loading messages')}</span>
          </div>
        ) : !messages?.length && !pending.length ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-[var(--accent-ink)]">
              <MessageCircle className="size-6" aria-hidden="true" />
            </span>
            <p className="font-semibold">{t('Start the conversation')}</p>
            <p className="text-sm text-muted-foreground">
              {t('Coordinate the details of "{0}" with {1}.', thread.jobTitle, firstName)}
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {(messages ?? []).map((message, index) => {
              const day = formatDayLabel(message.createdAt)
              const showDay = index === 0 || formatDayLabel(messages![index - 1].createdAt) !== day
              return (
                <li key={message.id}>
                  {showDay ? <DayDivider label={day} /> : null}
                  {message.type === 'marker' ? (
                    <p className="mx-auto w-fit max-w-[85%] rounded-full border border-border bg-secondary/60 px-3 py-1 text-center text-xs text-muted-foreground">
                      {message.body}
                    </p>
                  ) : message.type === 'report' ? (
                    <ReportNotice
                      key={message.id}
                      message={message}
                      thread={thread}
                      me={user?.id ?? -1}
                      onAppeal={handleReportAppeal}
                      appealed={appealedReportIds.has(Number(messageData(message).reportId))}
                     />
                   ) : message.type === 'appeal' ? (
                    Number(messageData(message).appellantId) === (user?.id ?? -1) ? (
                      <AppealNotice key={message.id} message={message} />
                    ) : (
                      <SystemNotice key={message.id} message={{ ...message, body: t('An appeal was filed within the 24-hour window. An admin will review both sides before deciding.') }} />
                    )
                  ) : message.type === 'system' ? (
                    <SystemNotice key={message.id} message={message} />
                  ) : (
                    <Bubble message={message} mine={message.senderId === user?.id} from={firstName} />
                  )}
                </li>
              )
            })}
            {pending.map((photo) => (
              <li key={photo.key} className="flex flex-col items-end">
                <FileImage file={photo.file} alt={t('Photo you are sending')} className="size-56 rounded-2xl object-cover opacity-70" />
                {/* One live region for both states, so a failed send is read out. */}
                <div role="status">
                  {photo.failed ? (
                    <button type="button" onClick={() => void sendPhoto(photo)} className="min-h-11 px-1 text-xs font-semibold text-destructive underline-offset-4 hover:underline">
                      {t('Not sent · Tap to retry')}
                    </button>
                  ) : (
                    <span className="mt-1 block px-1 text-[10px] text-muted-foreground">{t('Sending…')}</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Within thumb reach while typing. */}
      <div className="shrink-0 border-t border-border bg-card">
        <ChatAboutBar about={chatAbout(thread, user?.id)} />
      </div>
       {isSystemThread ? (
         <div className="shrink-0 bg-card px-4 pt-1 pb-3 text-center text-xs text-muted-foreground">
           {t('System notifications are automated. Use the Appeal button above if you need to dispute a report.')}
         </div>
       ) : isClosed ? (
         <div className="shrink-0 bg-card px-4 pt-1 pb-3 text-center text-xs text-muted-foreground">
           {CLOSED_NOTE}
         </div>
       ) : (
       <form
         onSubmit={submit}
         className="shrink-0 bg-card px-3 pt-1 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
       >
         <div className="flex items-center gap-2">
           <input
             id="chat-photo"
             type="file"
             accept="image/*"
             className="hidden"
             onChange={(e) => void pickPhoto(e)}
           />
           <Button
             ref={photoButtonRef}
             type="button"
             variant="ghost"
             size="icon-lg"
             className="size-11 shrink-0 rounded-full"
             disabled={isLocked || preparing}
             aria-label={t('Add a photo')}
             onClick={() => document.getElementById('chat-photo')?.click()}
           >
             {preparing ? <Loader2 className="animate-spin" aria-hidden="true" /> : <ImagePlus aria-hidden="true" />}
           </Button>
           <Input
             value={draft}
             onChange={(e) => setDraft(e.target.value)}
             placeholder={t('Message {0}...', firstName)}
             aria-label={t('Message')}
             autoComplete="off"
             disabled={isLocked}
             className="h-11 flex-1 rounded-full border-transparent bg-secondary px-4 text-base focus-visible:border-ring disabled:opacity-50"
           />
           <Button
             type="submit"
             size="icon-lg"
             className="size-11 shrink-0 rounded-full"
             disabled={isLocked || !draft.trim() || sending}
             aria-label={t('Send message')}
           >
             {sending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
           </Button>
         </div>
       </form>
       )}

      <BottomSheetModal isOpen={!!picked} onClose={closePreview} title={t('Send photo')}>
        {picked ? (
          <div className="flex min-h-0 flex-col gap-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <FileImage file={picked} alt={t('Photo you are sending')} className="max-h-[55dvh] min-h-0 w-full rounded-xl object-contain" />
            <Button
              autoFocus
              onClick={() => {
                void sendPhoto({ key: crypto.randomUUID(), file: picked, failed: false })
                closePreview()
              }}
            >
              {t('Send')}
            </Button>
          </div>
        ) : null}
      </BottomSheetModal>

      <AppealModal
        open={appealOpen}
        onOpenChange={setAppealOpen}
        reportId={appealReportId!}
        onSuccess={() => {
          setAppealOpen(false)
          setAppealReportId(null)
          void refreshAll()
          void globalMutate(CHAT_THREADS_KEY)
        }}
      />
      <QuickReportSheet
        threadId={thread.id}
        open={reportOpen}
        onOpenChange={setReportOpen}
        loading={reporting}
        onSubmitReport={submitQuickReport}
      />
    </div>
  )
}

function QuickReportSheet({
  threadId,
  open,
  onOpenChange,
  loading,
  onSubmitReport,
}: {
  threadId: number
  open: boolean
  onOpenChange: (open: boolean) => void
  loading: boolean
  onSubmitReport: (reason: string, note: string) => Promise<void>
}) {
  const reasons = chatReportReasons(threadId)
  const [reason, setReason] = useState(reasons[0].value)
  const [details, setDetails] = useState('')

  useEffect(() => {
    if (open) {
      setReason(reasons[0].value)
      setDetails('')
    }
  }, [open])

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (loading) return
    await onSubmitReport(reason, details.trim())
  }

  return (
    <Sheet open={open} onOpenChange={(nextOpen) => !loading && onOpenChange(nextOpen)}>
      <SheetContent
        side="top"
        className="mx-auto max-h-[85dvh] w-full max-w-md overflow-y-auto border-x border-warning-border bg-warning-soft pt-[max(1rem,env(safe-area-inset-top))] dark:bg-surface-sunken"
      >
        <SheetHeader>
          <SheetTitle className="text-foreground">{t('Report this conversation')}</SheetTitle>
          <SheetDescription className="text-muted-foreground">
            {t('Choose the reason that best fits. We\'ll include recent messages and photos for review.')}
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="flex flex-col gap-4 px-5 pb-5">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-semibold">{t('What happened?')}</legend>
            {reasons.map(({ value: option, label }) => (
              <label
                key={option}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-card px-3 py-2.5 text-sm text-foreground has-[:checked]:border-warning has-[:checked]:bg-warning-soft"
              >
                <input
                  type="radio"
                  name="chat-report-reason"
                  value={option}
                  checked={reason === option}
                  onChange={() => setReason(option)}
                  className="mt-0.5 accent-[var(--warning)]"
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="chat-report-details" className="text-sm font-semibold">
              {t('Details (optional)')}
            </label>
            <Textarea
              id="chat-report-details"
              value={details}
              onChange={(event) => {
                setDetails(event.currentTarget.value)
                event.currentTarget.style.height = 'auto'
                event.currentTarget.style.height = `${event.currentTarget.scrollHeight}px`
              }}
              showCount={false}
              placeholder={t('Add any context that may help our review.')}
              className="min-h-20 max-h-40 resize-y overflow-y-auto rounded-xl border-border bg-card"
            />
            <span className="text-right text-[11px] text-muted-foreground">{details.length}/500</span>
          </div>
          <SheetFooter className="flex-row justify-end p-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              {t('Cancel')}
            </Button>
            <Button type="submit" variant="destructiveSolid" disabled={loading || !reason}>
              {loading ? <BusyIcon /> : <ShieldAlert aria-hidden="true" />}
              {t('Submit Report')}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}

function DayDivider({ label }: { label: string }) {
  return (
    <div className="mb-3 flex items-center justify-center">
      <span className="rounded-full bg-secondary px-2.5 py-1 text-[10px] font-semibold text-muted-foreground">{label}</span>
    </div>
  )
}

function Bubble({ message, mine, from }: { message: ChatMessageDTO; mine: boolean; from: string }) {
  const photo = photoState(message)
  return (
    <div className={cn('flex flex-col', mine ? 'items-end' : 'items-start')}>
      {photo && photo !== 'expired' ? (
        <ChatPhoto url={photo.url} alt={mine ? t('Photo you sent') : t('Photo from {0}', from)} />
      ) : (
        <div
          className={cn(
            'max-w-[80%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed break-words whitespace-pre-wrap',
            mine ? 'rounded-br-md bg-primary text-primary-foreground' : 'rounded-bl-md bg-secondary text-foreground',
            photo === 'expired' && 'italic',
          )}
        >
          {photo === 'expired' ? t('Photo expired') : message.body}
        </div>
      )}
      <span className="mt-1 px-1 text-[10px] text-muted-foreground">
        {formatClock(message.createdAt)}
        {mine ? (message.readAt ? ' ' + t('· Read') : ' ' + t('· Sent')) : ''}
      </span>
    </div>
  )
}

function messageData(message: ChatMessageDTO) {
  try {
    return message.data ? (JSON.parse(message.data) as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

function appealWindowStatus(deadline: string | null) {
  if (!deadline) return 'closed'
  const parsedDeadline = parseManilaDateTime(deadline)
  return parsedDeadline && parsedDeadline.getTime() > Date.now() ? 'open' : 'closed'
}

function ReportNotice({
  message,
  thread,
  me,
  onAppeal,
  appealed = false,
}: {
  message: ChatMessageDTO
  thread: ChatThreadDTO
  me: number
  onAppeal: (reportId: number) => void
  appealed?: boolean
}) {
  const data = messageData(message)
  const reporterRole = (data.reporterRole ?? t('User')) as string
  const status = (data.status ?? 'PENDING') as string
  const appealStatus = (data.appealStatus ?? null) as AppealStatus | null
  const deadline = (data.appealDeadline ?? null) as string | null
  const isTerminal = status === 'RESOLVED' || status === 'REJECTED' || status === 'REFUNDED'
  // Once the report is resolved/rejected/refunded the appeal window is closed regardless of the
  // stored deadline, so the card never keeps showing "Open" after an admin decision.
  const windowStatus = isTerminal ? 'closed' : appealWindowStatus(deadline)
  const appealUnderReview =
    !isTerminal &&
    (appealStatus === 'PENDING' || status === 'APPEALED' || (appealStatus == null && appealed))
  const canAppeal =
    me === Number(data.targetUserId) &&
    status === 'PENDING' &&
    !appealUnderReview &&
    windowStatus === 'open'

  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-warning-border bg-warning-soft px-3.5 py-3 text-sm shadow-card">
       <div className="flex items-start gap-2">
         <AlertCircle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
         <div className="min-w-0 flex-1">
                       <span className="mb-1 inline-flex items-center rounded-full bg-warning/20 px-2 py-0.5 text-[10px] font-bold text-warning-ink">{t('System Notification')}</span>
           <p className="font-semibold leading-snug">{message.body}</p>
          <p className="mt-1 text-xs text-warning-ink">
            <span className="font-bold">{t('Reported by:')}</span> {reporterRole} &nbsp;·&nbsp;
            <span className="font-bold">{t('Gig:')}</span> {thread.jobTitle}
          </p>
          {(data.note as string) && (
            <p className="mt-1 text-xs text-warning-ink">
              <span className="font-bold">{t('Note:')}</span> {String(data.note)}
            </p>
          )}
          <p className="mt-1 text-xs text-warning-ink">
            <span className="font-bold">{t('Status:')}</span>{' '}
            {status === 'REFUNDED'
              ? t('Refunded')
              : status === 'RESOLVED'
              ? t('Resolved')
              : status === 'REJECTED'
              ? t('Rejected')
              : appealUnderReview
              ? t('Appealed — Under Review')
              : t('Pending')}
            &nbsp;·&nbsp;
            <span className="font-bold">{t('Appeal window:')}</span>{' '}
            {windowStatus === 'open' ? t('Open — closes {0}', deadline ? formatClock(deadline) : '') : t('Closed')}
          </p>
        </div>
      </div>
       {canAppeal ? (
                   <Button onClick={() => onAppeal(Number(data.reportId))} className="mt-2 h-9 px-3 text-xs font-bold">
           {t('Appeal')}
         </Button>
       ) : appealUnderReview ? (
                   <span className="mt-2 inline-flex items-center rounded-lg bg-warning/20 px-3 py-1.5 text-xs font-bold text-warning-ink">
           {me === Number(data.targetUserId)
             ? t('✓ Appeal Submitted — Under Review')
             : t('{0} Appealed — Under Review', reporterRole === 'Client' ? t('Gigster') : t('Client'))}
         </span>
       ) : null}
    </div>
  )
}

function AppealNotice({ message }: { message: ChatMessageDTO }) {
  const data = messageData(message)
  const appealStatus = (data.appealStatus ?? 'PENDING') as AppealStatus
  const statusLabel =
    appealStatus === 'APPROVED'
      ? t('Approved — Upheld')
      : appealStatus === 'REJECTED'
      ? t('Rejected — Denied')
      : t('Under Review')
  return (
    <div className="rounded-xl border border-info-border bg-info-soft px-3.5 py-3 text-sm shadow-card">
      <p className="font-semibold leading-snug">{message.body}</p>
      {(data.reason as string) && (
        <p className="mt-1 text-xs text-info-ink">
          <span className="font-bold">{t('Reason:')}</span> {String(data.reason)}
        </p>
      )}
      <p className="mt-1 text-xs text-info-ink">
        <span className="font-bold">{t('Status:')}</span> {statusLabel}
      </p>
    </div>
  )
}

function SystemNotice({ message }: { message: ChatMessageDTO }) {
  return (
    <div className="flex justify-center">
      <div className="max-w-[88%] rounded-2xl border border-secondary bg-secondary px-4 py-2.5 text-center shadow-sm dark:border-secondary/50 dark:bg-secondary/20">
        <p className="text-xs leading-relaxed text-muted-foreground">{message.body}</p>
      </div>
    </div>
  )
}