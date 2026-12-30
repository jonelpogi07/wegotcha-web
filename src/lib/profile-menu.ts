import { t } from './t.ts'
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
      { id: 'contact', title: t('Contact'), detail: '' },
      { id: 'settings', title: t('Settings'), detail: t('Theme, alerts') },
      { id: 'account', title: t('Account and security'), detail: t('Password') },
    ]
  }
  return [
    { id: 'businesses', title: t('My businesses'), detail: businesses.join(', ') || t('Store, services, stays, rider') },
    { id: 'saved', title: t('Saved'), detail: t('Gigs, gigsters, stores, services, stays') },
    { id: 'invite', title: t('Invites and promo codes'), detail: t('Free GigCoins') },
    { id: 'earnings', title: t('Earnings and schedule'), detail: t('Your ledger') },
    { id: 'work', title: t('My gigster work'), detail: t('Skills, days, rates') },
    { id: 'gcash', title: t('GCash account'), detail: t('Where people pay you') },
    { id: 'reviews', title: t('Reviews'), detail: '' },
    { id: 'contact', title: t('Contact and home location'), detail: '' },
    { id: 'settings', title: t('Settings'), detail: t('Theme, alerts') },
    { id: 'account', title: t('Account and security'), detail: t('Password, data') },
    { id: 'help', title: t('Ask wegotcha'), detail: t('Help with any question'), to: '/help/ask' },
  ]
}
