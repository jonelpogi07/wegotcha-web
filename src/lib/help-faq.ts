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
      'GigCoins are prepaid credits with one use: paying the wegotcha system fee for real-world jobs, services, store orders and stays completed through the app. Clients never pay GigCoins. When the work is completed, the gigster pays 10% of the gig price, and a store, property or service provider pays a service fee. You top up with GCash on the website, and an admin checks the payment. GigCoins never expire. A wrong, double or missing top-up is refunded. Other GigCoins cannot be refunded or cashed out.',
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
    question: 'How do I pay?',
    answer:
      'You pay the person directly, not wegotcha. For a gig or a service, pay by the method shown on it, cash or GCash. For a stay, pay at the property, plus a downpayment first if the host asks for one. For a store order, choose at checkout. Cash on delivery (COD): you pay the rider in cash when your order arrives. GCash to the store: the store confirms first, then you pay it by GCash and add the reference number and proof. You pay the rider nothing, because the store hands them the delivery fee. Riders see these orders as Payment First. If Cash on delivery cannot be used yet, the checkout tells you why.',
  },
  {
    id: 'track-order',
    question: 'Where is my order?',
    answer:
      'Open Home, then Stores, then My orders, and tap the order to see its status. When a rider has it, you can also see where the rider is. If something is wrong, use the buttons on the order page or message support.',
    link: { to: '/explore?tab=merchant&pill=mine', label: 'See my orders' },
  },
  {
    id: 'cancel',
    question: 'How do I cancel a gig or an order?',
    answer:
      'Open the gig or order and tap Cancel. A cancelled gig stays cancelled. Booking is free, so there are no GigCoins to return. If you already paid the store by GCash, the store sends the money back to you. If it does not, contact support with your order number.',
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
      'On the log in screen, tap Forgot password? and we email you a 6-digit code. Type the code and your new password. This logs your account out on every other device. If you joined with Google, tap Continue with Google instead. If you still know your password, open Profile, then Account and security, then Change password.',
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
      'Verify your phone and your ID first. Then open Profile. My businesses is for a store, home services, a property or being a rider. My gigster work is where you say what you can do, your price and your free days, so clients can book you. To take a gig, open Home, then Gigs, and apply. An admin checks new stores, services, properties and riders before they go live.',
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
      'Report it on the gig or stay before the code is used. You can do it once the start time or check-in time has passed. To report a host, you must be at the property, because we check your location. The other person can answer, and an admin decides. A confirmed no-show is a strike: the first is a warning, the second pauses the account for 7 days, and the third can end in a ban. A strike ends after 6 months. If a host marked you as a no-show but you came, open the stay and tap I was there. For a delivery, the rider waits 15 minutes at your address, then brings the items back to the store. If you paid by GCash, you do not get the money back. If you chose Cash on delivery, you cannot use it for 6 months.',
  },
  {
    id: 'qr-pin',
    question: 'What is the QR code or PIN for?',
    answer:
      'It proves that you met. The client, store or guest opens the code, and the person arriving scans it or types the 4-digit PIN. Only show yours when you are together, and for a delivery only when you have your order. After that, nobody can report a no-show or a missing delivery. For a gig, the hired person can then tap The work is done. The client has 24 hours to tap Not finished yet, or it is marked completed. If nobody taps anything, that happens after 3 days. If your phone is dead or lost, contact support and an admin can look up the PIN.',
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
      'Go to Profile, then Account and security, then Delete account. Type your password to confirm, or choose your Google account if you joined with Google. You must have no open gig, order, booking, report or appeal. Any GigCoins left are given up, and you confirm this in the dialog. The account is erased and disabled; ledger and safety records stay.',
    link: { to: '/profile/account', label: 'Open Account and security' },
  },
  {
    id: 'report-block',
    question: 'How do reporting and blocking work?',
    answer:
      'Tap Report on a profile or a listing and pick a reason. We answer within 7 days. Tap Block user to stop all new contact: their gigs stay out of your feed, you cannot apply to their gigs and they cannot send you new messages. Manage blocked users in Profile, then Account and security.',
    link: { to: '/profile/account', label: 'Open Account and security' },
  },
  {
    id: 'order-store',
    question: 'How do I order from a store?',
    answer:
      'Open Home, then Stores, and pick a store. Add the items you want, then set your delivery pin and how you will pay. The store confirms first. After that a rider brings your order. You can follow it in My orders.',
    link: { to: '/explore?tab=merchant', label: 'Browse stores' },
  },
  {
    id: 'delivery-fee',
    question: 'How much is the delivery fee?',
    answer:
      'All riders use one standard rate, based on the road distance from the store to your pin. There is a base fee for the first kilometers, then an amount is added for the distance after that. The rider keeps this fee. You see the exact fee at checkout, before you place the order. If the store is too far from you, it cannot deliver.',
  },
  {
    id: 'post-gig',
    question: 'How do I post a gig?',
    answer:
      'Tap Post Gig, the plus button at the bottom. Say what you need, the pay, the place and the day, then tap Post gig. Posting is free. People who can help will apply, and you choose one. To post the same gig later, open the old one and tap Post again.',
  },
  {
    id: 'gig-closed',
    question: 'Why did my gig close?',
    answer:
      'A gig for today asks you at the end of the day if you still need help. A flexible gig asks after 14 days. Open the gig and tap Yes, keep it open. If you do not answer in 24 hours, it closes so gigsters only see real work. A gig with a date closes when that time passes. A direct booking closes when it is not answered in 24 hours. You can always tap Post again.',
  },
  {
    id: 'no-applicants',
    question: 'What can I do if nobody applies to my gig?',
    answer:
      'We tell you when a gig has no applicants yet: after 2 hours for urgent gigs, and after a day for others. Open the gig to raise the pay, invite gigsters or close it.',
  },
  {
    id: 'hire',
    question: 'How do I choose or hire a gigster?',
    answer:
      'Open Home, then Gigs, then Posted, and open your gig to see who applied. Screen a person to chat with them, then send an offer. The gig starts after they accept. You can also open Gigsters in Home to book or invite someone. This is free for you.',
    link: { to: '/explore?tab=gigs&pill=mine', label: 'See my posted gigs' },
  },
  {
    id: 'apply-gig',
    question: 'How do I apply to a gig?',
    answer:
      'Your ID must be verified first. Open Home, then Gigs, open a gig and apply with a short message. You can offer your own price. If the client screens you, you can chat. If they send an offer, accept it to get the gig. See your applications in Applied.',
    link: { to: '/explore?tab=gigs&pill=incoming', label: 'See my applications' },
  },
  {
    id: 'book-service',
    question: 'How do I book a home service?',
    answer:
      'Open Home, then Services, and pick a provider. Choose a package, then set the place, the date and how you will pay. The provider must accept your request. You pay the provider directly. The total includes a service fee, which you see before you book.',
    link: { to: '/explore?tab=services', label: 'Browse services' },
  },
  {
    id: 'book-stay',
    question: 'How do I book a stay?',
    answer:
      'Open Home, then Stays, and pick a place. Set your dates and guests, choose a room, then tap Book. Dates that are taken cannot be picked. The host must accept. You pay at the property, unless the host asks for a downpayment first.',
    link: { to: '/explore?tab=properties', label: 'Browse places' },
  },
  {
    id: 'reviews',
    question: 'How do I leave a rating or review?',
    answer:
      'You can rate after the gig, order, service or stay is completed. Open it and tap Rate. For an order, you can rate the store and the rider. See the reviews about you in Profile, then Reviews.',
    link: { to: '/profile/reviews', label: 'See my reviews' },
  },
  {
    id: 'notifications',
    question: 'Why do I not get notifications?',
    answer:
      'Open Profile, then Settings, and turn on phone notifications. Also check in the settings of your phone that notifications are allowed. You can always see them in Notifications.',
    link: { to: '/profile/settings', label: 'Open Settings' },
  },
  {
    id: 'chat',
    question: 'Why can I not send a message?',
    answer:
      'For a gig, the chat opens after the client screens the application. For an order, it opens when a rider has it. A chat closes some time after the work ends. You can find them in Chats.',
  },
  {
    id: 'edit-profile',
    question: 'How do I change my name or photo?',
    answer:
      'Open Profile and tap Edit profile. You can change your photo, name, place, bio, Viber, WhatsApp, Messenger and Telegram. Your email cannot be changed. If your phone number is verified, message support to change it.',
  },
  {
    id: 'home-location',
    question: 'How do I set my location or address?',
    answer:
      'Your home location is in Profile, then Contact and home location. It is used to find gigs and deliveries near you, and to alert you about new gigs nearby. If you list your skills and free days in My gigster work, you get alerts only for gigs that fit them. For a gig, booking or order, you set the pin when you send it, so you can use a different place each time. Others see only about how far away it is. After both sides accept, the person you hired sees the pin and landmark and can open them in Google Maps or Waze. The barangay on your profile is where you live. Change it in Edit profile.',
    link: { to: '/profile/contact', label: 'Open Contact and home location' },
  },
  {
    id: 'support',
    question: 'How do I contact support?',
    answer:
      'Tap Ask wegotcha in Profile or on the Help page, type your question, then tap Message support under the answer. An admin answers by email. You can send 3 messages a day.',
  },
  {
    id: 'wrong-order',
    question: 'What if my order is wrong or something is missing?',
    answer:
      'Open the order in My orders. You can report the rider there if the problem is the delivery. If an item is wrong or missing, message support with your order number and what happened. An admin checks it.',
    link: { to: '/explore?tab=merchant&pill=mine', label: 'See my orders' },
  },
  {
    id: 'not-paid',
    question: 'What if I was not paid?',
    answer:
      'People on wegotcha pay each other directly, and wegotcha does not hold the money. First check your cash and GCash, then message the person in Chats. If they still do not pay, report them, or message support with the gig, order or booking and what happened. An admin reviews it.',
  },
  {
    id: 'manage-store',
    question: 'How do I add products or manage my store?',
    answer:
      'Open Profile, then My businesses, and open your store. Add or change items in Products. Turn off Store is open to pause orders. Your services, stays and rider work are in My businesses too.',
    link: { to: '/profile/businesses', label: 'Open My businesses' },
  },
  {
    id: 'approval',
    question: 'Why is my store, service, property or rider application still pending?',
    answer:
      'An admin checks every new one before it goes live, so it can take some time. Make sure your phone and ID are verified and the details are complete. You get an alert when there is an answer. If it takes too long, message support.',
    link: { to: '/profile/businesses', label: 'Open My businesses' },
  },
  {
    id: 'edit-gig',
    question: 'How do I edit or remove my gig?',
    answer:
      'Open Home, then Gigs, then Posted, and open your gig. Tap Edit gig to change it while it is still open. To remove it, cancel the gig. A cancelled gig stays cancelled.',
    link: { to: '/explore?tab=gigs&pill=mine', label: 'See my posted gigs' },
  },
  {
    id: 'who-can-use',
    question: 'Who can use wegotcha, and is it free?',
    answer:
      'You must be 18 or older. One person can have one account. An account is free, and so are posting a gig and booking a gigster. Store orders, stays and partner services add a service fee, which you see before you pay. If you earn here, you verify your ID first and pay a system fee in GigCoins only when the work is completed.',
  },
  {
    id: 'app-settings',
    question: 'How do I log out, change the theme or update the app?',
    answer:
      'Log out is at the bottom of Profile. The light or dark theme is in Profile, then Settings. To get the newest version, close wegotcha fully and open it again. If a screen looks wrong, use Clear cache and refresh in Settings.',
    link: { to: '/profile/settings', label: 'Open Settings' },
  },
]
