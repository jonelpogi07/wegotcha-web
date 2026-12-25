import { Link } from 'react-router'
import { LegalList, LegalPage, LegalSection } from '@/components/legal/legal-page'
import { SUPPORT_EMAIL } from '@/lib/legal'

/** Public page for the "delete account URL" that Google Play asks for. */
export function DeleteAccountPage() {
  return (
    <LegalPage title="Delete your wegotcha account">
      <LegalSection heading="Delete it yourself">
        <LegalList
          items={[
            'Log in to the wegotcha app or this website.',
            'Open Profile, then Account and security, then tap Delete account.',
            'Type your password to confirm. Finish any open gig, order, booking or report first.',
          ]}
        />
        <Link to="/profile/account" className="font-semibold text-foreground underline">Go to Account and security</Link>
      </LegalSection>
      <LegalSection heading="If you cannot log in">
        <p>
          Email{' '}
          <a className="underline" href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Delete my wegotcha account')}`}>{SUPPORT_EMAIL}</a>{' '}
          from the address on your account and ask us to delete it. We may ask a question to check it is yours.
        </p>
      </LegalSection>
      <LegalSection heading="What is deleted and what stays">
        <LegalList
          items={[
            'Deleted: your photo, phone, email, home pin, bio and notification addresses. Your name becomes "Deleted user". Any GigCoins left are given up.',
            'Kept: payment and GigCoin records, orders, bookings, reports, chat messages and the details you sent to apply as a partner, because they are financial and safety records.',
            'Kept for 1 year if your ID was approved: the ID type and two scrambled codes that tell us if the same person or ID is used again. Your ID photos and ID number are not kept.',
          ]}
        />
      </LegalSection>
    </LegalPage>
  )
}
