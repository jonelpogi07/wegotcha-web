import { LegalPage, LegalSection } from '@/components/legal/legal-page'
import { SUPPORT_EMAIL } from '@/lib/legal'

const FAQ: { question: string; answer: React.ReactNode }[] = [
  {
    question: 'What are GigCoins for?',
    answer: (
      <p>
        GigCoins are prepaid credits with one use: paying the wegotcha system fee for real-world jobs, services, store orders and stays completed through the app.
        Clients are not charged: posting a gig, screening applicants, and booking a gigster or a service are free. When the work is completed, the gigster pays a flat fee (currently 25 GigCoins), and a store, property or service provider pays a service fee.
        You top up with GCash on the website, and an admin checks the payment. GigCoins cannot be refunded or cashed out.
      </p>
    ),
  },
  {
    question: 'What is the service fee?',
    answer: (
      <p>
        The service fee is wegotcha's fee for running the app. It is 10% of the item subtotal, service rate or stay
        total, rounded up to the nearest peso, and shown on your receipt before you pay. The store, provider or host
        receives your total and is charged the same amount in GigCoins when the work is completed.
      </p>
    ),
  },
  {
    question: 'Why do you ask for my mobile number?',
    answer: (
      <p>
        So the person handling your order or booking can reach you. We ask once, at your first order, booking or gig post. The rider sees it only until your order is finished, and a host only while your stay is confirmed or you are checked in. One number works for one account. You can change it in Profile until it is verified.
      </p>
    ),
  },
  {
    question: 'How do I verify my phone number?',
    answer: (
      <p>
        Open Profile and tap Phone not verified, or Add your mobile number. We text a 6-digit code to your number, then you type it in. A person sends the code, so it can take a few hours. You need this before we can approve your ID. Never share the code: wegotcha will not call to ask for it.
      </p>
    ),
  },
  {
    question: 'Why do I need to verify my ID?',
    answer: (
      <p>
        You only need it to earn: to take gigs or deliveries, or to open a store, service or stay. Booking and ordering work without it. Open Profile, tap Verify your ID, then send your ID and a selfie holding it. An admin usually checks it within 24 hours, and the photos are deleted after. New accounts get their free GigCoins when the ID is approved, once per person.
      </p>
    ),
  },
  {
    question: 'How do I cancel a gig or an order?',
    answer: (
      <p>
        Open the gig or order and tap Cancel. A cancelled gig stays cancelled. Booking is free, so there are no GigCoins to return.
        Store orders that were already paid are refunded by an admin through GCash.
      </p>
    ),
  },
  {
    question: 'How does a downpayment for a stay work?',
    answer: <p>Some hosts ask for part of the total to hold your dates. You see it before you book. When the host accepts, you have 24 hours to send it to the host's GCash, then add the reference number and a screenshot. The stay is confirmed when the host finds the payment. You pay the rest at the property. You get all of it back if the host cancels or if you cancel 3 or more days before check-in. If you cancel later or do not arrive, the host keeps it. The host sends refunds, not wegotcha.</p>,
  },
  {
    question: 'How do I see what I earned?',
    answer: <p>Open Profile, then Earnings and schedule. It shows what you keep after system fees, your coming bookings, orders and deliveries, and every finished job. The amounts are the agreed prices, so check your cash and GCash for what you really received. You can download it as an Excel file.</p>,
  },
  {
    question: 'Where do I add my GCash account?',
    answer: <p>Open Profile, then GCash account. Add it once and it is used for your store, stays, services and gigs. Riders need one to apply, but stores still hand over the delivery fee in cash. Use an account in the same name as your ID.</p>,
  },
  {
    question: 'What if the other person does not show up?',
    answer: (
      <p>
        Report it on the gig, order or stay before the code is used. For gigs, the other party can answer with an appeal inside the window the app shows. An admin decides the result.
      </p>
    ),
  },
  {
    question: 'What is the QR code or PIN for?',
    answer: (
      <p>
        It proves that you met. The client, store or guest opens the code, and the person arriving scans it or types the 4-digit PIN. Only show yours when you are together, and for a delivery only when you have your order. After that, nobody can report a no-show or a missing delivery. If your phone is dead or lost, contact support and an admin can look up the PIN.
      </p>
    ),
  },
  {
    question: 'How do disputes and appeals work?',
    answer: (
      <p>
        A dispute is a report tied to a gig. The reported party can file one appeal with evidence. An admin reviews
        both sides and closes the report. User and listing reports are decided by the admin and have no appeal.
      </p>
    ),
  },
  {
    question: 'How does fingerprint login work?',
    answer: (
      <p>
        In the app, open Profile, then Account and security, and turn on Log in with fingerprint. Next time, tap Use fingerprint on the login screen. Your password still works. It turns off if you change your password or do not use it for 30 days. Anyone with a fingerprint saved on your phone can use it, so keep it off on a shared phone.
      </p>
    ),
  },
  {
    question: 'How do I delete my account?',
    answer: (
      <p>
        Go to Profile, then Account and security, then Delete account. Type your password to confirm. You must have no
        open gig, order, booking, report or appeal. Any GigCoins left are given up, and you confirm this in the dialog. The account is erased and disabled; ledger and
        safety records stay.
      </p>
    ),
  },
  {
    question: 'How do reporting and blocking work?',
    answer: (
      <p>
        Tap Report on a profile or a listing and pick a reason. Tap Block user to stop all new contact: their gigs
        stay out of your feed, you cannot apply to their gigs and they cannot send you new messages. Manage
        blocked users in Profile, then Account and security.
      </p>
    ),
  },
]

export function HelpPage() {
  return (
    <LegalPage title="Help">
      <LegalSection heading="Frequently asked questions">
        <div className="flex flex-col gap-2">
          {FAQ.map((item) => (
            <details key={item.question} className="rounded-xl border border-border bg-card px-3 py-2">
              <summary className="cursor-pointer text-sm font-semibold">{item.question}</summary>
              <div className="pt-2 text-sm text-muted-foreground">{item.answer}</div>
            </details>
          ))}
        </div>
      </LegalSection>
      <LegalSection heading="Still need help?">
        <p>
          Email{' '}
          <a className="font-semibold underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> with your account
          email and the gig or order number.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
