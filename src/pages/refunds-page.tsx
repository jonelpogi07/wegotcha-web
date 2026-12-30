import { LegalList, LegalPage, LegalSection } from '@/components/legal/legal-page'
import { SUPPORT_EMAIL } from '@/lib/legal'

export function RefundsPage() {
  return (
    <LegalPage title="Refund Policy">
      <LegalSection heading="When GigCoins are refunded">
        <LegalList
          items={[
            'GigCoins are prepaid credits. They never expire.',
            `We refund a top-up that was wrong: you paid twice, you paid the wrong amount, or you paid and the GigCoins were never added. Write to ${SUPPORT_EMAIL} with your account email and your GCash receipt. We answer within 7 days.`,
            'When a top-up was wrong, we send the money back or add the missing GigCoins. GigCoins that were added by mistake are taken back.',
            'Other top-ups cannot be refunded. GigCoins cannot be cashed out, converted to pesos, or transferred to another account.',
          ]}
        />
      </LegalSection>

      <LegalSection heading="Fees">
        <LegalList
          items={[
            'Posting a gig and booking a gigster or a service are free for the client, so there are no GigCoins to return when you cancel.',
            'Service fees charged in GigCoins to a store, service provider or property host on completion are not returned. A fee on cancelled work that was never charged is not taken. The fee charged to a gigster when a gig is completed is not returned.',
            'If a partner or gigster has fewer GigCoins than the fee, the balance is reduced to zero. The shortfall is logged for admin review and is not collected as debt.',
          ]}
        />
      </LegalSection>

      <LegalSection heading="Unused balance">
        <p>
          If you delete your account while you still hold GigCoins, you must confirm that you give them up. An
          unused balance is not paid out. If a top-up was wrong, ask for the refund before you delete the account.
        </p>
      </LegalSection>

      <LegalSection heading="Wrong or defective products and services">
        <LegalList
          items={[
            'If a product is defective, fake, or not what you ordered, tell the store as soon as you can and send a photo. The store must repair it, replace it, or give your money back, as the law requires.',
            'If a service was not done as agreed, the provider must fix it or give back a fair part of the price.',
            'This also applies after the QR code or PIN is used.',
            `If the seller does not help you, write to ${SUPPORT_EMAIL} with the order or booking number. An admin reviews it and can suspend the seller.`,
          ]}
        />
      </LegalSection>

      <LegalSection heading="Cancellations, no-shows and orders">
        <LegalList
          items={[
            'A cancelled gig stays cancelled.',
            'A no-show or a cancelled booking can be reported. An admin reviews the report and the appeal. A confirmed report is a strike for the other person. No GigCoins are paid out, because posting and booking are free.',
            'If you are not at your address when the rider comes, the rider waits 15 minutes and brings the items back to the store. A GCash payment is then not returned.',
            'Once the QR code or PIN is used, a no-show or a missing delivery can no longer be reported.',
            'When you pay a store by GCash, the money goes straight to the store. wegotcha does not hold it, so the store returns it to you if there is a refund. If the store does not, contact support with your order number. An admin reviews it and can suspend the store.',
            "For a stay with a downpayment, the host returns all of it by GCash if the host cancels, if you cancel 3 or more days before check-in, if you cancel before the host confirms your payment, or if the host never confirms it. If you cancel later or do not arrive, the host keeps it.",
            "wegotcha does not hold downpayments. If a host does not return yours, report the host and keep your GCash receipt. An admin reviews it and can suspend the host.",
          ]}
        />
      </LegalSection>

      <LegalSection heading="Complaints">
        <LegalList
          items={[
            `If you think a charge is wrong, or something went wrong with an order, a gig, a service or a stay, write to ${SUPPORT_EMAIL} with your account email, the gig or order number, and what happened.`,
            'We answer within 7 days.',
            'If we do not answer in 7 days, or you do not agree with our answer, you can bring your complaint to the Department of Trade and Industry (DTI).',
            'Nothing in this policy takes away the rights you have under Philippine law.',
          ]}
        />
      </LegalSection>
    </LegalPage>
  )
}
