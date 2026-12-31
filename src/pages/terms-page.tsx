import { LegalList, LegalPage, LegalSection } from '@/components/legal/legal-page'
import { SUPPORT_EMAIL } from '@/lib/legal'

export function TermsPage() {
  return (
    <LegalPage title="Terms of Use">
      <LegalSection heading="What wegotcha is">
        <p>wegotcha is a meeting place for barangay gigs, deliveries, stores, services and stays. We only connect people. The people who use wegotcha make the agreement with each other, and they agree on the work, the price and the schedule themselves. wegotcha sets only two things about price: the lowest pay a gig can have, and the standard delivery rate explained below. wegotcha is not a party to that agreement, and it does not do the work, sell the goods or run the stays.</p>
      </LegalSection>

      <LegalSection heading="Independent people, not employees">
        <LegalList
          items={[
            'wegotcha has no employees among the people who earn here. Gigsters, riders, stores, service providers and property hosts are independent. They work for themselves.',
            'wegotcha is not the employer, agent or partner of anyone who uses it. It does not set your hours, does not tell you how to do the work, and does not promise a number of gigs, orders or bookings.',
            'You may use other apps and take other work at the same time.',
            'You bring your own tools, vehicle, licences and permits, and you pay your own taxes and costs.',
          ]}
        />
      </LegalSection>

      <LegalSection heading="Your free choice">
        <LegalList
          items={[
            'You decide when to be available and what to accept. It is your choice to apply for a gig, take a delivery, confirm an order or approve a booking. wegotcha will never force you.',
            'You may refuse any offer, order, delivery or booking without a penalty from wegotcha. You do not have to give a reason.',
            'Clients are free too. They choose who to hire, where to buy and where to stay.',
            'Once you accept, please keep your word. A no-show or a cancelled booking can be reported by the other person, as explained below.',
          ]}
        />
      </LegalSection>

      <LegalSection heading="Deliveries">
        <LegalList
          items={[
            'Riders are independent. wegotcha sets one standard delivery rate based on distance, so the price is fair and clear for everyone.',
            'The rate is a base fee for the first kilometers, plus an amount for the distance after that. It is the same for all riders.',
            'The rider sees the fee before accepting, may refuse any delivery without penalty, and keeps the delivery fee.',
            'If the client is not at the delivery address, the rider contacts them and waits there for 15 minutes. After that the rider brings the items back to the store. If the client paid by GCash, the payment is not returned and the rider keeps the delivery fee. If the order was Cash on delivery, the store gives the rider back what the rider paid for the items, no delivery fee is paid, and the client cannot use Cash on delivery for 6 months.',
          ]}
        />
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
            'Clients are not charged GigCoins. Posting a gig, screening applicants and booking a gigster are free. For a store order, a stay or a partner service, a service fee is added to the total you pay. The GigCoin fee is charged only when the work is completed.',
            'A store, service provider or property host sets its own prices. When you pay through wegotcha, the receipt shows the price plus a service fee (10% by default, rounded up to the nearest peso). You pay that total to the partner. When the order, job or stay is completed, the partner pays the same service fee to wegotcha in GigCoins. A gigster pays 10% of the agreed price in GigCoins (wegotcha can change this percent, and the app shows the fee before you apply) when a gig they were hired for is completed, whether it was a direct booking or a regular gig; the person who posts or books pays nothing extra, and screening applicants is free.',
            'If a partner or gigster has fewer GigCoins than the fee, their balance is reduced to zero and the shortfall is logged for admin review.',
            'You can top up GigCoins with GCash on the website. An admin checks the payment before the GigCoins are added.',
            'GigCoins never expire. A wrong, double or missing top-up is refunded. Other GigCoins cannot be refunded or cashed out. See the Refund Policy for the full rule.',
            "A property host may ask for a downpayment to hold your dates. After the host accepts, you have 24 hours to send it to the host's own GCash. The host must return all of it if the host cancels, if you cancel 3 or more days before check-in, if you cancel before the host confirms your payment, or if the host never confirms it. If you cancel later or do not arrive, the host keeps it. wegotcha does not hold this money and cannot return it for the host, but it can suspend a host who breaks this rule.",
          ]}
        />
      </LegalSection>

      <LegalSection heading="Gigs, cancellations and no-shows">
        <p>
          A client can cancel an open gig. After the arrival code is used, the hired person can say that the work is done. The client then has 24 hours to say it is not finished, and after that the gig is marked completed. The client can also mark it completed at any time. If nobody does anything, it is marked completed 3 days after the code was used, unless the client says it is not finished. For a gig paid by the hour, the hours worked are written down when it is completed, and the fee is counted from them. Anyone who cancels after the code was used must give a reason, which the other party and an admin can read. A booking that is not answered within 24 hours closes by itself. A gig where the hired person never arrived closes by itself 3 days after its date, or after 14 days when it has no date (3 days when it is urgent). Do not mark a gig complete until the work is really finished. The reported party can answer with an appeal within the window that the app shows.
        </p>
        <p>When you meet, the client, store or guest shows a QR code or 4-digit PIN, and the person arriving scans it or types it. A gig cannot be completed, an order cannot be picked up or delivered, and a guest cannot be checked in without it.</p>
        <p>After the start time and before the code is used, you can report that the other party is not there. An admin decides. A confirmed no-show is a strike: the first is a warning, the second pauses the account for 7 days, and the third can end in a ban. A strike ends after 6 months. After it is used, a no-show or a missing delivery can no longer be reported, but a cancellation still can. Only show your code when you are together, and for a delivery only when you have your order.</p>
      </LegalSection>

      <LegalSection heading="Selling and offering on wegotcha">
        <LegalList
          items={[
            'You may only offer what the law allows, and you need your own permits for it. The Community Guidelines list what is not allowed.',
            'Show the true price, photo and description. The store, provider or host is responsible for what they sell, do or rent out.',
            'If a product is wrong or defective, the store must repair it, replace it, or give the money back. See the Refund Policy.',
            'An admin can remove a product or listing that breaks the rules.',
          ]}
        />
      </LegalSection>

      <LegalSection heading="Reports, blocks and enforcement">
        <p>
          You can report a user or a listing and you can block a user. Blocked users cannot apply to your gigs,
          appear in your feed, or send you new messages. Admins review reports. An admin may dismiss a report,
          resolve it, or suspend the reported account. See the Community Guidelines for the rules we enforce.
        </p>
      </LegalSection>

      <LegalSection heading="Complaints and your rights">
        <LegalList
          items={[
            `Write to ${SUPPORT_EMAIL} if you have a complaint. We answer complaints and reports within 7 days.`,
            'If we do not answer in 7 days, or you do not agree with our answer, you can bring a consumer complaint to the Department of Trade and Industry (DTI).',
            'Nothing in these terms takes away the rights you have under Philippine law, or removes a responsibility that the law gives to wegotcha.',
          ]}
        />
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
