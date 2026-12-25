/** Help questions and answers, shown on Help and by Ask wegotcha. The app has its own copy with its own top-up text. */
export interface HelpTopic {
  id: string
  question: string
  answer: string
  /** The page that solves it. */
  link?: { to: string; label: string }
}

export const HELP_FAQ: HelpTopic[] = [
  {
    id: 'gigcoins',
    question: 'What are GigCoins for?',
    answer:
      'GigCoins are prepaid credits with one use: paying the wegotcha system fee for real-world jobs, services, store orders and stays completed through the app. Clients are not charged: posting a gig, screening applicants, and booking a gigster or a service are free. When the work is completed, the gigster pays a flat fee (currently 25 GigCoins), and a store, property or service provider pays a service fee. You top up with GCash on the website, and an admin checks the payment. GigCoins cannot be refunded or cashed out.',
    link: { to: '/top-up', label: 'Open my GigCoins' },
  },
  {
    id: 'top-up',
    question: 'How do I top up GigCoins?',
    answer:
      'Open Profile and tap your GigCoins at the top. Pay the GCash account shown there, then send the reference number and your receipt. An admin checks it before the GigCoins are added, so it is not instant.',
    link: { to: '/top-up', label: 'Top up' },
  },
  {
    id: 'service-fee',
    question: 'What is the service fee?',
    answer:
      'The service fee is wegotcha\'s fee for running the app. It is 10% of the item subtotal, service rate or stay total, rounded up to the nearest peso, and shown on your receipt before you pay. The store, provider or host receives your total and is charged the same amount in GigCoins when the work is completed.',
  },
  {
    id: 'payment',
    question: 'How do I pay for a store order?',
    answer:
      'Choose at checkout. Cash on delivery (COD): you pay the rider in cash when your order arrives. GCash to the store: the store confirms first, then you pay it by GCash and add the reference number and proof. You pay the rider nothing, because the store hands them the delivery fee. Riders see these orders as Payment First. If Cash on delivery cannot be used yet, the checkout tells you why.',
  },
  {
    id: 'track-order',
    question: 'Where is my order?',
    answer:
      'Open Explore, then Merchant, then My orders, and tap the order to see its status. When a rider has it, you can also see where the rider is. If something is wrong, use the buttons on the order page or message support.',
    link: { to: '/explore?tab=merchant&pill=mine', label: 'See my orders' },
  },
  {
    id: 'cancel',
    question: 'How do I cancel a gig or an order?',
    answer:
      'Open the gig or order and tap Cancel. A cancelled gig stays cancelled. Booking is free, so there are no GigCoins to return. Store orders that were already paid are refunded by an admin through GCash.',
    link: { to: '/explore?tab=merchant&pill=mine', label: 'See my orders' },
  },
  {
    id: 'mobile-number',
    question: 'Why do you ask for my mobile number?',
    answer:
      'So the person handling your order or booking can reach you. We ask once, at your first order, booking or gig post. The rider sees it only until your order is finished, and a host only while your stay is confirmed or you are checked in. One number works for one account. You can change it in Profile until it is verified.',
    link: { to: '/profile/contact', label: 'Open Contact' },
  },
  {
    id: 'verify-phone',
    question: 'How do I verify my phone number?',
    answer:
      'Open Profile and tap Phone not verified, or Add your mobile number. We text a 6-digit code to your number, then you type it in. A person sends the code, so it can take a few hours. You need this before we can approve your ID. Never share the code: wegotcha will not call to ask for it.',
    link: { to: '/verify-phone', label: 'Verify my phone' },
  },
  {
    id: 'email-code',
    question: 'I did not get the code in my email. What can I do?',
    answer:
      'Check your spam folder and that the email is typed correctly. The code works for 15 minutes, and you can ask for up to 5 codes a day. If none arrive, email support.',
  },
  {
    id: 'password',
    question: 'What if I forgot my password?',
    answer:
      'Ask an admin to reset it: email support from the email of your account. If you still know your password, open Profile, then Account and security, then Change password.',
    link: { to: '/profile/account', label: 'Open Account and security' },
  },
  {
    id: 'verify-id',
    question: 'Why do I need to verify my ID?',
    answer:
      'You only need it to earn: to take gigs or deliveries, or to open a store, service or stay. Booking and ordering work without it. Open Profile, tap Verify your ID, then send your ID and a selfie holding it. An admin usually checks it within 24 hours, and the photos are deleted after. New accounts get their free GigCoins when the ID is approved, once per person.',
    link: { to: '/verify-id', label: 'Verify my ID' },
  },
  {
    id: 'start-earning',
    question: 'How do I start earning?',
    answer:
      'Verify your phone and your ID first. Then open Profile. My businesses is for a store, home services, a property or being a rider. My gigster work is for your skills and rates. To take a gig, open Explore, then Gigs, and apply. An admin checks new stores, services, properties and riders before they go live.',
    link: { to: '/profile/businesses', label: 'Open My businesses' },
  },
  {
    id: 'earnings',
    question: 'How do I see what I earned?',
    answer:
      'Open Profile, then Earnings and schedule. It shows what you keep after system fees, your coming bookings, orders and deliveries, and every finished job. The amounts are the agreed prices, so check your cash and GCash for what you really received. You can download it as an Excel file.',
    link: { to: '/profile/earnings', label: 'Open my earnings' },
  },
  {
    id: 'gcash',
    question: 'Where do I add my GCash account?',
    answer:
      'Open Profile, then GCash account. Add it once and it is used for your store, stays, services and gigs. Riders need one to apply, but stores still hand over the delivery fee in cash. Use an account in the same name as your ID.',
    link: { to: '/profile/gcash', label: 'Open GCash account' },
  },
  {
    id: 'downpayment',
    question: 'How does a downpayment for a stay work?',
    answer:
      'Some hosts ask for part of the total to hold your dates. You see it before you book. When the host accepts, you have 24 hours to send it to the host\'s GCash, then add the reference number and a screenshot. The stay is confirmed when the host finds the payment. You pay the rest at the property. You get all of it back if the host cancels or if you cancel 3 or more days before check-in. If you cancel later or do not arrive, the host keeps it. The host sends refunds, not wegotcha.',
    link: { to: '/explore?tab=properties&pill=mine', label: 'See my stays' },
  },
  {
    id: 'no-show',
    question: 'What if the other person does not show up?',
    answer:
      'Report it on the gig, order or stay before the code is used. For gigs, the other party can answer with an appeal inside the window the app shows. An admin decides the result.',
  },
  {
    id: 'qr-pin',
    question: 'What is the QR code or PIN for?',
    answer:
      'It proves that you met. The client, store or guest opens the code, and the person arriving scans it or types the 4-digit PIN. Only show yours when you are together, and for a delivery only when you have your order. After that, nobody can report a no-show or a missing delivery. If your phone is dead or lost, contact support and an admin can look up the PIN.',
  },
  {
    id: 'disputes',
    question: 'How do disputes and appeals work?',
    answer:
      'A dispute is a report tied to a gig. The reported party can file one appeal with evidence. An admin reviews both sides and closes the report. User and listing reports are decided by the admin and have no appeal.',
  },
  {
    id: 'fingerprint',
    question: 'How does fingerprint login work?',
    answer:
      'In the app, open Profile, then Account and security, and turn on Log in with fingerprint. Next time, tap Use fingerprint on the login screen. Your password still works. It turns off if you change your password or do not use it for 30 days. Anyone with a fingerprint saved on your phone can use it, so keep it off on a shared phone.',
  },
  {
    id: 'delete-account',
    question: 'How do I delete my account?',
    answer:
      'Go to Profile, then Account and security, then Delete account. Type your password to confirm. You must have no open gig, order, booking, report or appeal. Any GigCoins left are given up, and you confirm this in the dialog. The account is erased and disabled; ledger and safety records stay.',
    link: { to: '/profile/account', label: 'Open Account and security' },
  },
  {
    id: 'report-block',
    question: 'How do reporting and blocking work?',
    answer:
      'Tap Report on a profile or a listing and pick a reason. Tap Block user to stop all new contact: their gigs stay out of your feed, you cannot apply to their gigs and they cannot send you new messages. Manage blocked users in Profile, then Account and security.',
    link: { to: '/profile/account', label: 'Open Account and security' },
  },
]
