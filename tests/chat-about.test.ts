import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chatAbout } from '../src/lib/chat-about.ts'

const gig = { id: 40, jobId: 30, jobTitle: 'Fix roof', jobStatus: 'OPEN', applicationStatus: 'SCREENING', posterId: 7 } as const
const other = { jobId: null, jobStatus: null, applicationStatus: null, posterId: 7 }

test('a gig and a service booking show their kind, their status and open their page', () => {
  assert.deepEqual(chatAbout(gig, 8), { kind: 'Gig', title: 'Fix roof', status: 'SCREENING', link: '/jobs/30' })
  assert.equal(chatAbout({ ...gig, serviceBooking: true }, 8).kind, 'Service')
  assert.equal(chatAbout({ ...gig, jobStatus: 'CANCELLED' }, 8).status, 'CANCELLED')
})

test('a store chat and a rider chat open the order they are about', () => {
  assert.deepEqual(chatAbout({ ...other, id: -4_000_001_023, jobTitle: 'Store · Nena Fresh Market · Order #1023' }, 7), {
    kind: 'Store', title: 'Nena Fresh Market · Order #1023', status: null, link: '/orders/1023',
  })
  assert.deepEqual(chatAbout({ ...other, id: -3_000_001_023, jobTitle: 'Delivery · Nena Fresh Market' }, 7), {
    kind: 'Delivery', title: 'Nena Fresh Market · Order #1023', status: null, link: '/orders/1023',
  })
  // The rider and the store.
  assert.deepEqual(chatAbout({ ...other, id: -5_000_001_023, jobTitle: 'Delivery · Nena Fresh Market' }, 7), {
    kind: 'Delivery', title: 'Nena Fresh Market · Order #1023', status: null, link: '/orders/1023',
  })
})

test('a stay chat opens the guest\'s stays, or the owner\'s bookings; staff have no such list', () => {
  const stay = { ...other, id: -2_000_000_016, jobTitle: 'Villa · 2026-12-30–2026-12-31' }
  assert.deepEqual(chatAbout(stay, 8), { kind: 'Stay', title: stay.jobTitle, status: null, link: '/explore?tab=properties&pill=mine' })
  assert.equal(chatAbout(stay, 7).link, '/explore?tab=properties&pill=incoming')
  assert.equal(chatAbout({ ...stay, asStaff: true }, 9).link, null)
})
