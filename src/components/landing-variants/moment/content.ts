import { PHOTOS } from '@/components/landing/content'

// Sample rooms for the helix and the inspect section. Labelled as samples on the page.
export const MO_ROOMS = [
  { type: 'Self-contain', area: 'Akoka', rent: 350000, walk: '6 min to Gate 2', photo: PHOTOS.bedroom },
  { type: 'Mini flat', area: 'Onike', rent: 520000, walk: '9 min to Main Gate', photo: PHOTOS.livingRoom },
  { type: 'Shared room', area: 'Yaba', rent: 180000, walk: '10 min to Gate 2', photo: PHOTOS.twinRoom },
  { type: 'Single room', area: 'Bariga', rent: 220000, walk: '12 min to Gate 1', photo: PHOTOS.sharedRoom },
  { type: 'Compound', area: 'Akoka', rent: 300000, walk: '5 min to Gate 2', photo: PHOTOS.compound },
] as const

export const MO_FEES = [
  { label: 'Rent, 1 year', amount: 350000 },
  { label: 'Agreement fee', amount: 35000 },
  { label: 'Caution fee', amount: 50000 },
  { label: 'Service charge', amount: 25000 },
  { label: 'Agency fee', amount: 0 },
] as const

export function naira(n: number) {
  return `₦${n.toLocaleString('en-NG')}`
}

export function nairaShort(n: number) {
  return `₦${Math.round(n / 1000)}K`
}

export const MO_SECTIONS = [
  { id: 'rooms', label: 'Rooms' },
  { id: 'inspect', label: 'Inspect' },
  { id: 'proof', label: 'Proof' },
  { id: 'schools', label: 'Schools' },
  { id: 'questions', label: 'Questions' },
] as const

export function tag(i: number) {
  return `[${String(i + 1).padStart(2, '0')}]`
}
