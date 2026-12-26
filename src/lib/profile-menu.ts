export type ProfilePageId = 'businesses' | 'saved' | 'invite' | 'earnings' | 'work' | 'gcash' | 'reviews' | 'contact' | 'settings' | 'account' | 'help'

export interface ProfileMenuRow {
  id: ProfilePageId
  title: string
  detail: string
  /** Where the row goes when it is not a Profile page. */
  to?: string
}

/** The Profile menu. A page missing here is one this person cannot open. */
export function profileMenu({ admin, businesses = [] }: { admin: boolean; businesses?: string[] }): ProfileMenuRow[] {
  if (admin) {
    return [
      { id: 'contact', title: 'Contact', detail: '' },
      { id: 'settings', title: 'Settings', detail: 'Theme, alerts' },
      { id: 'account', title: 'Account and security', detail: 'Password' },
    ]
  }
  return [
    { id: 'businesses', title: 'My businesses', detail: businesses.join(', ') || 'Store, services, stays, rider' },
    { id: 'saved', title: 'Saved places', detail: 'Stores, services, stays' },
    { id: 'invite', title: 'Invites and promo codes', detail: 'Free GigCoins' },
    { id: 'earnings', title: 'Earnings and schedule', detail: 'Your ledger' },
    { id: 'work', title: 'My gigster work', detail: 'Skills, days, rates' },
    { id: 'gcash', title: 'GCash account', detail: 'Where people pay you' },
    { id: 'reviews', title: 'Reviews', detail: '' },
    { id: 'contact', title: 'Contact and home location', detail: '' },
    { id: 'settings', title: 'Settings', detail: 'Theme, alerts' },
    { id: 'account', title: 'Account and security', detail: 'Password, data' },
    { id: 'help', title: 'Ask wegotcha', detail: 'Help with any question', to: '/help/ask' },
  ]
}
