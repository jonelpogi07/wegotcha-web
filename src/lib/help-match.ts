// Finds the Help topic for a typed question, the same file in the app and the website. English, Tagalog and Taglish.
// Topic ids are shared with HelpService.TOPICS on the server.

/** `sure`: words that name the topic. `maybe`: words that only point to it. Words of 5+ letters also match inside a longer word ("nagcancel"). */
const KEYWORDS: Record<string, { sure: string[]; maybe: string[] }> = {
  gigcoins: { sure: ['what are gigcoin', 'what is gigcoin', 'ano ang gigcoin', 'ano yung gigcoin', 'para saan ang gigcoin', 'what is gc', 'no gigcoin', 'walang gigcoin', 'wala akong gigcoin', 'not enough gigcoin', 'kulang ang gigcoin', 'nabawasan ang gigcoin', 'ano ang gc', 'cash out', 'cashout'], maybe: ['gigcoin', 'gig coin', 'coins', 'balance', 'free', 'libre', 'bayad ba'] },
  'top-up': { sure: ['top up', 'topup', 'buy gigcoin', 'bumili ng gigcoin', 'add gigcoin', 'load gigcoin', 'pa load', 'mag load'], maybe: ['load', 'buy', 'bumili', 'dagdag'] },
  'service-fee': { sure: ['service fee', 'system fee', 'commission', 'komisyon', '10 percent', 'magkano ang fee', 'how much is the fee'], maybe: ['fee', 'kaltas', 'percent', 'singil', 'bawas'] },
  payment: { sure: ['cod', 'cash on delivery', 'payment first', 'pay online', 'how do i pay', 'how to pay', 'paano magbayad', 'paano mag bayad', 'paano ang bayad'], maybe: ['pay', 'payment', 'bayad', 'magbayad', 'cash', 'online'] },
  'track-order': { sure: ['where is my order', 'nasaan ang order', 'nasaan na', 'asan na', 'track', 'order status', 'wala pa ang order', 'hindi dumating ang order', 'di dumating ang order', 'matagal ang order'], maybe: ['order', 'delivery', 'deliver', 'dumating', 'late', 'nasaan'] },
  cancel: { sure: ['cancel order', 'cancel gig', 'cancel ng order', 'cancel ng gig', 'cancel ang order', 'cancel ang gig', 'cancel my order', 'cancel my gig', 'cancel a gig', 'cancel an order', 'cancel the order', 'cancel the gig'], maybe: ['cancel', 'kansel', 'refund', 'stop', 'ibalik', 'change my mind'] },
  'mobile-number': { sure: ['why do you ask for my mobile', 'why do you need my number', 'bakit kailangan ang number', 'change my number', 'change number', 'palitan ang number', 'magpalit ng number'], maybe: ['number', 'mobile', 'numero'] },
  'verify-phone': { sure: ['verify my phone', 'verify phone', 'verify number', 'phone not verified', 'sms code', 'text code', 'code sa text', 'sms'], maybe: ['phone', 'code', 'otp', 'text', 'number', 'verify'] },
  'email-code': { sure: ['email code', 'code sa email', 'code in my email', 'no email', 'walang email', 'hindi dumating ang code sa email'], maybe: ['email', 'code', 'otp', 'sign up', 'register', 'spam'] },
  password: { sure: ['password', 'cannot log in', 'can t log in', 'cant login', 'di makapag login', 'hindi makapag login', 'hindi ako makalogin'], maybe: ['login', 'log in', 'nakalimutan', 'forgot', 'reset'] },
  'verify-id': { sure: ['verify my id', 'verify id', 'verified id', 'verified ang id', 'verified ang aking id', 'id not verified', 'id verification', 'selfie', 'why do you need my id', 'approve ang id', 'approved ang id', 'my id', 'id ko'], maybe: ['id', 'verify', 'verified', 'approve', 'approved', 'license', 'passport'] },
  'start-earning': { sure: ['how to earn', 'how do i earn', 'start earning', 'paano kumita', 'be a rider', 'become a rider', 'maging rider', 'apply as rider', 'mag apply', 'open a store', 'magtayo ng store', 'mag bukas ng store', 'magbukas ng tindahan', 'become a gigster', 'maging gigster', 'list my property', 'maglagay ng property', 'become a host', 'maging host', 'offer a service'], maybe: ['earn', 'kumita', 'apply', 'rider', 'store', 'tindahan', 'trabaho', 'raket', 'work'] },
  earnings: { sure: ['earning', 'see what i earned', 'my income', 'ledger', 'kinita', 'kita ko', 'magkano ang kita', 'my schedule'], maybe: ['earned', 'income', 'schedule', 'history', 'kita', 'excel'] },
  gcash: { sure: ['my gcash', 'gcash account', 'gcash number', 'add gcash', 'change gcash', 'gcash ko', 'maglagay ng gcash'], maybe: ['gcash'] },
  downpayment: { sure: ['downpayment', 'down payment', 'reservation fee', 'paunang bayad', 'reserve a stay', 'cancel my stay', 'cancel ang stay', 'cancel ng stay', 'stay refund', 'refund my stay', 'refund ng stay'], maybe: ['stay', 'hotel', 'resort', 'host', 'reservation', 'booking'] },
  'no-show': { sure: ['no show', 'did not show up', 'not show up', 'didn t show up', 'did not come', 'hindi sumipot', 'di sumipot', 'hindi dumating ang gigster', 'hindi dumating ang client', 'hindi nagpakita'], maybe: ['dumating', 'sumipot', 'absent'] },
  'qr-pin': { sure: ['qr', 'pin', '4 digit', 'scan'], maybe: ['code'] },
  disputes: { sure: ['dispute', 'appeal', 'reklamo', 'apela'], maybe: ['complain', 'report', 'problem', 'problema'] },
  fingerprint: { sure: ['fingerprint', 'finger print', 'face login', 'biometric', 'daliri'], maybe: ['face'] },
  'delete-account': { sure: ['delete my account', 'delete account', 'close my account', 'burahin ang account', 'tanggalin ang account', 'i delete ang account', 'remove my account'], maybe: ['delete', 'account', 'burahin', 'tanggalin'] },
  'report-block': { sure: ['block', 'report a user', 'report someone', 'i report', 'scammer', 'scam', 'manloloko', 'naloko', 'mag report', 'rude', 'harass', 'bastos'], maybe: ['report', 'fake', 'peke', 'user'] },
  'order-store': { sure: ['how to order', 'how do i order', 'how can i order', 'paano umorder', 'paano mag order', 'paano ako mag order', 'paano ako umorder', 'pano umorder', 'pano mag order', 'order food', 'buy food', 'bumili ng pagkain', 'umorder ng pagkain', 'how to buy'], maybe: ['order', 'pagkain', 'food', 'menu', 'products', 'store'] },
  'delivery-fee': { sure: ['delivery fee', 'rider fee', 'runner fee', 'shipping fee', 'bayad sa delivery', 'magkano ang delivery', 'magkano delivery', 'how much is delivery', 'bayad sa rider', 'too far for delivery', 'masyadong malayo'], maybe: ['delivery', 'rider', 'malayo', 'distance', 'fee'] },
  'post-gig': { sure: ['post a gig', 'post gig', 'post a job', 'post my gig', 'posting a gig', 'mag post', 'magpost', 'paano mag post ng gig', 'gumawa ng gig', 'create a gig'], maybe: ['post', 'gig', 'job', 'trabaho'] },
  'gig-closed': { sure: ['why did my gig close', 'gig was closed', 'gig closed', 'nagsara ang gig', 'nagsara yung gig', 'still need help', 'keep my gig open'], maybe: ['closed', 'close', 'nagsara'] },
  'no-applicants': { sure: ['nobody applies', 'nobody applied', 'no applicants', 'no one applied', 'no one is applying', 'walang nag apply', 'walang nag apply sa gig', 'walang nag aapply', 'walang nag a apply', 'raise the pay'], maybe: ['nobody', 'walang'] },
  hire: { sure: ['hire', 'choose an applicant', 'sino ang nag apply', 'book a gigster', 'mag book ng gigster', 'invite a gigster', 'find a worker', 'maghanap ng gigster', 'accept an applicant', 'screen an applicant'], maybe: ['gigster', 'applicants', 'applicant', 'invite', 'worker', 'screen', 'offer'] },
  'apply-gig': { sure: ['apply to a gig', 'apply for a gig', 'apply to gig', 'apply sa gig', 'mag apply sa gig', 'mag apply ng gig', 'my application', 'application ko', 'send a pitch', 'find a gig', 'find gigs', 'maghanap ng gig', 'kumuha ng gig', 'take a gig'], maybe: ['apply', 'application', 'pitch', 'gig', 'applied'] },
  'book-service': { sure: ['book a service', 'book service', 'book a home service', 'home service', 'mag book ng service', 'magpa service', 'cleaning', 'linis', 'plumber', 'tubero', 'electrician', 'elektrisyan', 'aircon', 'repair', 'magpagawa'], maybe: ['service', 'provider', 'package', 'book', 'booking'] },
  'book-stay': { sure: ['book a stay', 'book stay', 'book a room', 'book a hotel', 'book a resort', 'mag book ng room', 'mag book ng kwarto', 'mag book ng hotel', 'mag book ng resort', 'mag book ng stay', 'how to book hotel', 'available dates', 'available na dates', 'check in time'], maybe: ['stay', 'room', 'kwarto', 'hotel', 'resort', 'book', 'booking', 'dates', 'guest', 'check in'] },
  reviews: { sure: ['rating', 'review', 'mag rate', 'rate a', 'rate the', 'rate my', 'how to rate', 'paano mag rate', 'feedback'], maybe: ['rate', 'stars', 'comment'] },
  notifications: { sure: ['notification', 'notif', 'walang alert', 'no alerts', 'push alert', 'turn on alerts', 'turn off alerts'], maybe: ['alert', 'alerts', 'sound', 'tunog'] },
  chat: { sure: ['chat', 'cannot message', 'can t message', 'cant message', 'send a message', 'di maka message', 'hindi maka message', 'di makapag message', 'conversation', 'inbox'], maybe: ['message', 'mensahe', 'reply'] },
  'edit-profile': { sure: ['edit profile', 'edit my profile', 'change my name', 'change name', 'change my photo', 'change photo', 'profile picture', 'profile photo', 'palitan ang pangalan', 'palitan ang name', 'palitan ang photo', 'palitan ang picture', 'change my email', 'change email', 'palitan ang email', 'magpalit ng email'], maybe: ['profile', 'name', 'photo', 'picture', 'pangalan', 'litrato', 'email'] },
  'home-location': { sure: ['home location', 'my location', 'my address', 'change address', 'change my address', 'delivery address', 'palitan ang address', 'palitan ang location', 'address ko', 'location ko', 'delivery pin', 'map pin', 'wrong address', 'maling address'], maybe: ['address', 'location', 'lokasyon', 'tirahan', 'map'] },
  support: { sure: ['contact support', 'message support', 'customer service', 'customer support', 'talk to a human', 'talk to an admin', 'talk to admin', 'kausapin ang admin', 'contact admin', 'contact the admin', 'real person', 'makausap ang admin', 'email support'], maybe: ['support', 'admin', 'tulong', 'help', 'contact'] },
  'wrong-order': { sure: ['wrong item', 'order is wrong', 'something is missing', 'wrong order', 'missing item', 'kulang ang order', 'kulang ang item', 'mali ang order', 'maling order', 'maling item', 'damaged item', 'sira ang order', 'sira ang item', 'sirang item'], maybe: ['kulang', 'mali', 'wrong', 'missing', 'damaged', 'sira', 'order', 'item'] },
  'not-paid': { sure: ['not paid', 'did not pay', 'didn t pay', 'not pay me', 'hindi nagbayad', 'di nagbayad', 'hindi ako binayaran', 'di ako binayaran', 'hindi binayaran', 'unpaid'], maybe: ['bayaran', 'binayaran', 'nagbayad', 'paid'] },
  'manage-store': { sure: ['add product', 'add a product', 'add products', 'magdagdag ng product', 'maglagay ng product', 'edit my product', 'edit product', 'manage my store', 'close my store', 'isara ang store', 'pause my store', 'my business'], maybe: ['product', 'store', 'menu', 'tindahan', 'pause'] },
  approval: { sure: ['store still pending', 'pending ang store', 'pending pa ang store', 'pending pa rin ang store', 'service still pending', 'pending ang service', 'pending pa ang service', 'property still pending', 'pending ang property', 'pending pa ang property', 'rider application still pending', 'pending ang rider', 'pending pa ang rider', 'store not approved', 'store not verified'], maybe: ['pending', 'approve', 'approved', 'approval', 'waiting', 'verified'] },
  'edit-gig': { sure: ['edit my gig', 'edit a gig', 'edit gig', 'edit ang gig', 'change my gig', 'baguhin ang gig', 'burahin ang gig', 'delete my gig', 'delete a gig', 'delete gig', 'remove my gig', 'tanggalin ang gig'], maybe: ['edit', 'gig', 'baguhin', 'remove'] },
  'who-can-use': { sure: ['app free', 'is it free', 'is wegotcha free', 'wegotcha free', 'libre ba ang app', 'libre ba ang wegotcha', 'libre ba ito', 'may bayad ba ang app', 'how old', 'ilang taon', 'minimum age', 'age limit', '2 accounts', 'two accounts', 'dalawang account', 'second account', 'what is wegotcha', 'ano ang wegotcha'], maybe: ['free', 'libre', 'age', 'edad'] },
  'app-settings': { sure: ['log out', 'logout', 'sign out', 'mag logout', 'dark mode', 'light mode', 'change theme', 'change the theme', 'update the app', 'update ang app', 'update app', 'i update', 'clear cache', 'app is slow', 'mabagal ang app', 'not loading', 'ayaw mag load', 'app crash'], maybe: ['theme', 'update', 'slow', 'mabagal', 'settings', 'bug', 'error'] },
}

const fold = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

/** Topics that fit, best first. `sure` means the first one can be shown without asking. */
export function matchHelp(question: string): { topics: string[]; sure: boolean } {
  const text = ` ${fold(question)} `
  const words = text.trim().split(' ')
  const has = (keyword: string) =>
    keyword.includes(' ') ? text.includes(` ${keyword}`) : words.some((word) => word === keyword || (keyword.length >= 5 && word.includes(keyword)))
  const ranked = Object.entries(KEYWORDS)
    .map(([id, { sure, maybe }]) => {
      const named = sure.filter(has)
      // A longer name is a better sign: "verify id" beats "verify".
      return { id, named: named.length > 0, score: named.reduce((sum, k) => sum + 2 + k.split(' ').length, 0) + maybe.filter(has).length }
    })
    .filter((topic) => topic.score > 0)
    .sort((a, b) => b.score - a.score)
  return { topics: ranked.slice(0, 3).map((topic) => topic.id), sure: Boolean(ranked[0]?.named) && ranked[0].score > (ranked[1]?.score ?? 0) }
}

export const HELP_TOPIC_IDS = Object.keys(KEYWORDS)
