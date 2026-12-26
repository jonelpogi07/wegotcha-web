import { t } from '@/lib/t'
import { Link } from 'react-router'
import { MessageCircleQuestion } from 'lucide-react'
import { LegalPage, LegalSection } from '@/components/legal/legal-page'
import { buttonVariants } from '@/components/ui/button'
import { HELP_FAQ } from '@/lib/help-faq'
import { SUPPORT_EMAIL } from '@/lib/legal'
import { cn } from '@/lib/utils'

export function HelpPage() {
  return (
    <LegalPage title={t('Help')} draft={false}>
      <Link to="/help/ask" className={cn(buttonVariants({ size: 'lg' }), 'h-12 w-full')}>
        <MessageCircleQuestion aria-hidden="true" />
        {t('Ask wegotcha')}
      </Link>
      <LegalSection heading={t('Frequently asked questions')}>
        <div className="flex flex-col gap-2">
          {HELP_FAQ.map((item) => (
            <details key={item.id} className="rounded-xl border border-border bg-card px-3 py-2">
              <summary className="cursor-pointer text-sm font-semibold">{item.question}</summary>
              <p className="pt-2 text-sm text-muted-foreground">{item.answer}</p>
            </details>
          ))}
        </div>
      </LegalSection>
      <LegalSection heading={t('Still need help?')}>
        <p>
          {t('Email')}{' '}
          <a className="font-semibold underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>{' '}{t('with your account email and the gig or order number.')}
        </p>
      </LegalSection>
    </LegalPage>
  )
}
