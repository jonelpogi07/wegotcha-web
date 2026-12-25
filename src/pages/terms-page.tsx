import { LegalList, LegalPage, LegalSection } from '@/components/legal/legal-page'
import { SUPPORT_EMAIL } from '@/lib/legal'

export function TermsPage() {
  return (
    <LegalPage title="Terms of Use">
      <LegalSection heading="What wegotcha is">
        <p>
          wegotcha is a marketplace for barangay gigs. It connects people who need help with people who can do
          the work. wegotcha is not the employer, and it is not a party to the work agreement. The client and
          the gigster agree on the job, the price and the schedule themselves.
        </p>
      </LegalSection>

      <LegalSection heading="Your account">
        <LegalList
          items={[
            'You need a real email address to sign up, and a valid phone number to order, book or post a gig.',
            'You must be 18 years old or older to use the service.',
            'To earn (gigs, deliveries, a store, a service or a stay), you must verify your ID first. One person can have one account, and an ID can be used on one account only.',
            'Sending a fake, edited or borrowed ID is not allowed, and the account can be suspended.',
            'You are responsible for what happens under your account. Do not share your password.',
            'You can delete your account at any time from your Profile page.',
          ]}
        />
      </LegalSection>

      <LegalSection heading="GigCoins">
        <LegalList
          items={[
            'GigCoins are prepaid credits with one use: paying the wegotcha system fee for real-world jobs, services, store orders and stays completed through the app. They are not money, they have no cash value, and they cannot buy anything else.',
            'Clients are not charged GigCoins. Posting a gig, screening applicants, and booking a gigster or a service are free. The fee is charged only when the work is completed.',
            'A store, service provider or property host sets its own prices. When you pay through wegotcha, the receipt shows the price plus a service fee (10% by default, rounded up to the nearest peso). You pay that total to the partner. When the order, job or stay is completed, the partner pays the same service fee to wegotcha in GigCoins. A gigster pays a flat fee (currently 25 GigCoins) when a gig they were hired for is completed, whether it was a direct booking or a regular gig; the person who posts or books pays nothing extra, and screening applicants is free.',
            'If a partner or gigster has fewer GigCoins than the fee, their balance is reduced to zero and the shortfall is logged for admin review.',
            'You can top up GigCoins with GCash on the website. An admin checks the payment before the GigCoins are added.',
            'GigCoins cannot be refunded or cashed out. See the Refund Policy for the full rule.',
            "A property host may ask for a downpayment to hold your dates. After the host accepts, you have 24 hours to send it to the host's own GCash. The host must return all of it if the host cancels, if you cancel 3 or more days before check-in, if you cancel before the host confirms your payment, or if the host never confirms it. If you cancel later or do not arrive, the host keeps it. wegotcha does not hold this money and cannot return it for the host, but it can suspend a host who breaks this rule.",
          ]}
        />
      </LegalSection>

      <LegalSection heading="Gigs, cancellations and no-shows">
        <p>
          A client can cancel an open gig. Do not mark a gig complete until the work is really finished. The reported
          party can answer with an appeal within the window that the app shows.
        </p>
        <p>When you meet, the client, store or guest shows a QR code or 4-digit PIN, and the person arriving scans it or types it. A gig cannot be completed, an order cannot be picked up or delivered, and a guest cannot be checked in without it.</p>
        <p>Before the code is used, you can report that the other party is not there. After it is used, a no-show or a missing delivery can no longer be reported, but a cancellation still can. Only show your code when you are together, and for a delivery only when you have your order.</p>
      </LegalSection>

      <LegalSection heading="Reports, blocks and enforcement">
        <p>
          You can report a user or a listing and you can block a user. Blocked users cannot apply to your gigs,
          appear in your feed, or send you new messages. Admins review reports. An admin may dismiss a report,
          resolve it, or suspend the reported account. See the Community Guidelines for the rules we enforce.
        </p>
      </LegalSection>

      <LegalSection heading="Changes to these terms">
        <p>
          We may change these terms. When we publish a new version, the app asks you to accept it before you
          continue. If you do not agree, stop using the service and delete your account.
        </p>
      </LegalSection>

      <LegalSection heading="Contact">
        <p>
          Write to <a className="underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> for any question about
          these terms.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
