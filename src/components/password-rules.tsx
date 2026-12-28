import { t } from '@/lib/t'
import { Check, X } from 'lucide-react'
import { tooEasy } from '@/lib/easy-password'
import { cn } from '@/lib/utils'

/** The two rules for a new password, ticked while the person types. */
export function PasswordRules({ password, personal }: { password: string; personal: (string | null | undefined)[] }) {
  const easy = tooEasy(password, personal)
  const rules = [
    { met: password.length >= 8, text: t('At least 8 characters') },
    { met: !easy, text: easy ? t('Too easy to guess') : t('Not easy to guess') },
  ]
  // The empty list stays on the page, so a screen reader also hears the first lines.
  return (
    <ul aria-live="polite" className={password ? 'flex flex-col gap-1 text-xs' : 'sr-only'}>
      {password && rules.map(({ met, text }, i) => {
        const Icon = met ? Check : X
        return (
          <li key={i} aria-atomic="true" className={cn('flex items-center gap-1.5', met ? 'text-muted-foreground' : 'text-destructive')}>
            <Icon className="size-3.5 shrink-0" aria-hidden="true" />
            {text}
            {met ? <span className="sr-only"> {t('Done')}</span> : null}
          </li>
        )
      })}
    </ul>
  )
}
