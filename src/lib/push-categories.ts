import { t } from './t.ts'

export type CategoryId = 'chat' | 'rider-jobs' | 'my-gigs' | 'orders' | 'wallet' | 'nearby-gigs' | 'account'

/** Alert kinds a person can turn off. Same ids and names as the phone app and PushCategory.java. */
export const PUSH_CATEGORIES: readonly { id: CategoryId; name: string }[] = [
  { id: 'chat', name: t('Chat') },
  { id: 'rider-jobs', name: t('Rider jobs') },
  { id: 'my-gigs', name: t('My gigs') },
  { id: 'orders', name: t('Orders & bookings') },
  { id: 'wallet', name: t('Wallet') },
  { id: 'nearby-gigs', name: t('Nearby gigs') },
  { id: 'account', name: t('Account') },
]
