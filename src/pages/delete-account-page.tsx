import { t } from '@/lib/t'
import { Link } from 'react-router'
import { LegalList, LegalPage, LegalSection } from '@/components/legal/legal-page'
import { SUPPORT_EMAIL } from '@/lib/legal'

/** Public page for the "delete account URL" that Google Play asks for. */
export function DeleteAccountPage() {
  return (
    <LegalPage title={t('Delete your wegotcha account')}>
      <LegalSection heading={t('Delete it yourself')}>
        <LegalList
          items={[
            t('Log in to the wegotcha app or this website.'),
            t('Open Profile, then Account and security, then tap Delete account.'),
            t('Type your password to confirm, or choose your Google account if you joined with Google. Finish any open gig, order, booking or report first.'),
          ]}
        />
        <Link to="/profile/account" className="font-semibold text-foreground underline">{t('Go to Account and security')}</Link>
      </LegalSection>
      <LegalSection heading={t('If you cannot log in')}>
        <p>
          {t('Email')}{' '}
          <a className="underline" href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(t('Delete my wegotcha account'))}`}>{SUPPORT_EMAIL}</a>{' '}{t('from the address on your account and ask us to delete it. We may ask a question to check it is yours.')}
        </p>
      </LegalSection>
      <LegalSection heading={t('What is deleted and what stays')}>
        <LegalList
          items={[
            t('Deleted: your photo, the photos on your gigs and reviews, your phone, email, home pin, bio and notification addresses. Your name becomes "Deleted user". Any GigCoins left are given up.'),
            t('Kept: payment and GigCoin records, orders, bookings, reports, chat messages and the details you sent to apply as a partner, because they are financial and safety records.'),
            t('Kept for 1 year if your ID was approved: the ID type and two scrambled codes that tell us if the same person or ID is used again. Your ID photos and ID number are not kept.'),
          ]}
        />
      </LegalSection>
    </LegalPage>
  )
}
