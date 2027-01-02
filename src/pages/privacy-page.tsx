import { LegalList, LegalPage, LegalSection } from '@/components/legal/legal-page'
import { SUPPORT_EMAIL } from '@/lib/legal'

export function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <LegalSection heading="Your rights under RA 10173">
        <LegalList
          items={[
            'This policy follows the Data Privacy Act of 2012 (Republic Act No. 10173).',
            'You have the right to know how your data is used, to say no to it, to see it, to correct it, and to have it erased or blocked.',
            'You also have the right to get a copy of your data that you can take with you, to be paid for damage caused by wrong use of your data, and to complain to the National Privacy Commission.',
            'You can download a copy of your data and delete your account from the Profile page.',
          ]}
        />
      </LegalSection>

      <LegalSection heading="Who is responsible for your data">
        <LegalList
          items={[
            `wegotcha decides how your data is used and is responsible for keeping it safe. For any question or request about your data, write to ${SUPPORT_EMAIL}.`,
            'We use your data to give you the service you asked for, because you agreed, to keep people safe, or because the law asks for it.',
            'We always ask for your consent before you send an ID and a selfie. You can say no, and you can still book and order.',
            'You can take back your consent at any time by writing to us or deleting your account.',
          ]}
        />
      </LegalSection>

      <LegalSection heading="What we collect">
        <LegalList
          items={[
            'Profile details: name, email, photo and bio, and your Viber, WhatsApp, Messenger and Telegram if you add them. We ask for your phone number at your first order, booking or gig post, and your barangay and city when you verify your ID or save them in your profile.',
            'If you use Continue with Google: your name, your email and an ID number for your Google account. We never get your Google password, contacts or files.',
            'Your home pin and the location of gigs, orders and bookings you post or accept.',
            'Where you are at that moment, when you report that a host is not at the property. We use it to check that you are there.',
            'Voice input: when you use voice-to-gig, your speech is turned into text to fill the gig form.',
            'Your vehicle details when you apply as a rider, and one GCash account (name, number and QR code) if people pay you.',
            'Messages you send in gig chats and the reports and appeals you file.',
            'GigCoin activity and receipts: top-ups, proof of payment and service fees.',
            'At sign-up you confirm that you are 18 or older. We ask for your birth date only when you verify your ID.',
            "A rider's live location while the app is open and the rider is available, and during a delivery. During a delivery the Android app keeps sending it while the rider uses another app, such as Google Maps, and shows a notification the whole time. It stops when the delivery ends.",
            'What broke when the app or website has a problem, without your name or account.',
            'Photos you choose to upload, and the photo a rider takes of the items at the store. The client, the store, the rider and admins can see that photo. When you scan a code, no picture is saved.',
            'To earn on wegotcha, you send a photo of your ID, a selfie holding it, the ID type, the ID number and your birth date. We use them only to check who you are, that you are 18 or older, and that one person has one account. You do not need this to book or order.',
            "Your phone's notification address, so we can send you alerts.",
            'If you turn on fingerprint login: your fingerprint or face stays on your phone and we never get it. We only keep a scrambled code of the login key saved on that phone.',
          ]}
        />
      </LegalSection>

      <LegalSection heading="Who can see it">
        <LegalList
          items={[
            'Other users see your public profile: name, photo, barangay, city, rating and services. They do not see your email, phone or home pin.',
            'Logged-in users can see when you are active now, or when you were last active in the past 30 days. You can turn this off in Profile > Settings.',
            'Phone, Viber and WhatsApp numbers, Messenger, Telegram, and the exact place of a gig are shared with the other party only after both sides accept. Before that, others see only about how far away it is.',
            'The rider delivering your order sees your phone number until the order is finished. The host of your stay sees it while the stay is confirmed or you are checked in.',
            'Your GCash account is shown only to a person who needs to pay you, and to admins.',
            'Admins see account details, documents, reports and top-up proofs to moderate the platform.',
            'Your ID photo and selfie are private. Only admins can open them, and only until they decide.',
            "The client and the store can see the rider's location during their delivery.",
            "Companies that help us run the app get only what they need: hosting and photo storage, maps and address search, phone notifications, sending email codes, and your phone's speech service when you use voice. When you use voice to write a gig, or ask us to polish it, its text goes to an AI service that improves the wording. If you type a question in Ask wegotcha, it may go to an AI service to find the right Help topic, without your name and with emails and long numbers removed.",
            'Some of these companies keep or process data on computers outside the Philippines. We stay responsible for your data there.',
            'We do not sell your data and we do not show it to advertisers.',
          ]}
        />
      </LegalSection>

      <LegalSection heading="How long we keep it">
        <p>
          Your data stays while your account exists. When you delete your account, we remove your photo, the photos on your gigs and reviews, your phone,
          email, home pin, bio and push subscriptions, and the account shows only the name "Deleted user".
          Ledger entries, orders, bookings, reports, chat messages and documents you sent to apply as a partner stay, because they are financial and safety records. Open
          gigs, orders, bookings and reports must be settled before you can delete the account. Your shop, service,
          property and driver listings are turned off.
        </p>
      </LegalSection>

      <LegalSection heading="Your ID check">
        <LegalList
          items={[
            'ID photos and selfies are deleted soon after an admin decides, or after 7 days if nobody could review them. The ID number and birth date are cleared at the same time.',
            'If your ID is approved, we keep the result, the ID type, and two scrambled codes made from your ID number and from your name and birth date. Nobody can read your details from the codes. They only tell us if the same person or ID is used again.',
            'If you delete your account, the codes stay for 1 year, then they are deleted. This stops people from making new accounts to get around a rule or to get free GigCoins again. The codes of a suspended account stay while it is suspended.',
          ]}
        />
      </LegalSection>

      <LegalSection heading="Your choices">
        <LegalList
          items={[
            'Download my data: your Profile page gives you a JSON file with your account data.',
            'Delete account: your Profile page erases and disables the account after you type your password or confirm with Google.',
            'Report or block: use the report and block buttons to stop contact from another user.',
          ]}
        />
      </LegalSection>

      <LegalSection heading="Contact">
        <p>
          For privacy requests, write to{' '}
          <a className="underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
