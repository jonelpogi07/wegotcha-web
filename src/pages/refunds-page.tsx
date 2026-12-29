import { LegalList, LegalPage, LegalSection } from '@/components/legal/legal-page'
import { SUPPORT_EMAIL } from '@/lib/legal'

export function RefundsPage() {
  return (
    <LegalPage title="Refund Policy">
      <LegalSection heading="GigCoins are not refundable">
        <p>
          GigCoins are prepaid credits. Top-ups and purchased GigCoins cannot be refunded and cannot be cashed
          out, converted to pesos, or transferred to another account. This rule is a business decision of the
          owner and applies to every top-up.
        </p>
      </LegalSection>

      <LegalSection heading="Post costs and completion fees">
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
          If you delete your account while you still hold GigCoins, you must confirm that you give them up. Because
          GigCoins cannot be refunded or cashed out, an unused balance has no peso value and is not paid out.
        </p>
      </LegalSection>

      <LegalSection heading="Cancellations, no-shows and orders">
        <LegalList
          items={[
            'A cancelled gig stays cancelled.',
            'A no-show or a cancelled booking can be reported. An admin reviews the report and the appeal.',
            'Once the QR code or PIN is used, a no-show or a missing delivery can no longer be reported.',
            'When you pay a store by GCash, the money goes straight to the store. wegotcha does not hold it, so the store returns it to you if there is a refund. If the store does not, contact support with your order number. An admin reviews it and can suspend the store.',
            "For a stay with a downpayment, the host returns all of it by GCash if the host cancels, if you cancel 3 or more days before check-in, if you cancel before the host confirms your payment, or if the host never confirms it. If you cancel later or do not arrive, the host keeps it.",
            "wegotcha does not hold downpayments. If a host does not return yours, report the host and keep your GCash receipt. An admin reviews it and can suspend the host.",
          ]}
        />
      </LegalSection>

      <LegalSection heading="Disputes">
        <p>
          If you think a charge is wrong, write to{' '}
          <a className="underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> with your account email, the
          gig or order number, and what happened. An admin will review it.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
