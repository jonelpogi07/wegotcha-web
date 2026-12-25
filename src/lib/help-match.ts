// Finds the Help topic for a typed question, the same file in the app and the website. English, Tagalog and Taglish.
// Topic ids are shared with HelpService.TOPICS on the server.

/** `sure`: words that name the topic. `maybe`: words that only point to it. Words of 5+ letters also match inside a longer word ("nagcancel"). */
const KEYWORDS: Record<string, { sure: string[]; maybe: string[] }> = {
  gigcoins: { sure: ['what are gigcoin', 'what is gigcoin', 'ano ang gigcoin', 'ano yung gigcoin', 'para saan ang gigcoin', 'what is gc', 'ano ang gc', 'cash out', 'cashout'], maybe: ['gigcoin', 'gig coin', 'coins', 'balance', 'free', 'libre', 'bayad ba'] },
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
  'start-earning': { sure: ['how to earn', 'how do i earn', 'start earning', 'paano kumita', 'be a rider', 'become a rider', 'maging rider', 'apply as rider', 'mag apply', 'open a store', 'magtayo ng store', 'mag bukas ng store', 'magbukas ng tindahan', 'become a gigster', 'maging gigster', 'list my property', 'offer a service'], maybe: ['earn', 'kumita', 'apply', 'rider', 'store', 'tindahan', 'trabaho', 'raket', 'work'] },
  earnings: { sure: ['earning', 'my income', 'ledger', 'kinita', 'kita ko', 'magkano ang kita', 'my schedule'], maybe: ['earned', 'income', 'schedule', 'history', 'kita', 'excel'] },
  gcash: { sure: ['my gcash', 'gcash account', 'gcash number', 'add gcash', 'change gcash', 'gcash ko', 'maglagay ng gcash'], maybe: ['gcash'] },
  downpayment: { sure: ['downpayment', 'down payment', 'reservation fee', 'paunang bayad', 'reserve a stay', 'cancel my stay', 'cancel ang stay', 'cancel ng stay', 'stay refund', 'refund my stay', 'refund ng stay'], maybe: ['stay', 'hotel', 'resort', 'host', 'reservation', 'booking'] },
  'no-show': { sure: ['no show', 'did not show up', 'not show up', 'didn t show up', 'did not come', 'hindi sumipot', 'di sumipot', 'hindi dumating ang gigster', 'hindi dumating ang client', 'hindi nagpakita'], maybe: ['dumating', 'sumipot', 'absent'] },
  'qr-pin': { sure: ['qr', 'pin', '4 digit', 'scan'], maybe: ['code'] },
  disputes: { sure: ['dispute', 'appeal', 'reklamo', 'apela'], maybe: ['complain', 'report', 'problem', 'problema'] },
  fingerprint: { sure: ['fingerprint', 'finger print', 'face login', 'biometric', 'daliri'], maybe: ['face'] },
  'delete-account': { sure: ['delete my account', 'delete account', 'close my account', 'burahin ang account', 'tanggalin ang account', 'i delete ang account', 'remove my account'], maybe: ['delete', 'account', 'burahin', 'tanggalin'] },
  'report-block': { sure: ['block', 'report a user', 'report someone', 'i report', 'scammer', 'scam', 'manloloko', 'harass', 'bastos'], maybe: ['report', 'fake', 'peke', 'user'] },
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
