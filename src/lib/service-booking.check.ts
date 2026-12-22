// Self-check for service-booking.ts. Run: node src/lib/service-booking.check.ts
import assert from 'node:assert/strict'
import { cancelGigNote, isServiceBooking, serviceBookingTotal, storeClosedReason } from './service-booking.ts'

const booking = (status: string) => ({ status, sourceType: 'SERVICE', targetProviderId: 3 }) as never
assert.equal(isServiceBooking(booking('OPEN')), true)
assert.equal(isServiceBooking({ status: 'OPEN', sourceType: 'STANDARD' } as never), false)
assert.match(cancelGigNote(booking('OPEN')), /get your GigCoins back/)
assert.match(cancelGigNote(booking('IN_PROGRESS')), /not returned/)
assert.match(cancelGigNote({ status: 'OPEN' } as never), /free/)
assert.deepEqual(serviceBookingTotal(2505, null), { fee: 251, total: 2756 })

const store = { acceptingOrders: false, canReceivePayment: false, isOpen: true, open24Hours: false, openTime: '08:00' }
assert.equal(storeClosedReason(store), 'This store is not taking orders yet.')
assert.equal(storeClosedReason({ ...store, canReceivePayment: undefined }), 'This store is closed. It opens at 08:00.')
assert.equal(storeClosedReason({ ...store, canReceivePayment: true, isOpen: false }), 'This store is paused by the owner right now.')
assert.equal(storeClosedReason({ ...store, acceptingOrders: true }), null)
console.log('service-booking ok')
