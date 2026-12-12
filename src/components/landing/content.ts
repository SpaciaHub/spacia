// Placeholder photography. Swap these for real photos of rooms around Akoka and Yaba.
export const PHOTOS = {
  bedroom: '/images/rooms/bedroom.jpg',
  twinRoom: '/images/rooms/twin-room.jpg',
  sharedRoom: '/images/rooms/shared-room.jpg',
  livingRoom: '/images/rooms/living-room.jpg',
  compound: '/images/rooms/compound.jpg',
} as const

// Sample content. Every item here is labelled SAMPLE on the page until it is wired to live listings.
export const SAMPLE_ROOMS = [
  { area: 'Akoka', type: 'Self-contain', price: '₦350K/yr', walk: '6 min', photo: PHOTOS.bedroom },
  { area: 'Yaba', type: 'Shared room', price: '₦180K/yr', walk: '10 min', photo: PHOTOS.twinRoom },
  { area: 'Bariga', type: 'Single room', price: '₦220K/yr', walk: '12 min', photo: PHOTOS.sharedRoom },
  { area: 'Onike', type: 'Mini flat', price: '₦520K/yr', walk: '9 min', photo: PHOTOS.livingRoom },
  { area: 'Akoka', type: 'Compound', price: '₦300K/yr', walk: '5 min', photo: PHOTOS.compound },
] as const

export const SAMPLE_RECEIPT = {
  title: 'Self-contain, Akoka',
  lines: [
    { label: 'Rent (1 yr)', amount: 350000 },
    { label: 'Agency fee', amount: 0 },
    { label: 'Agreement fee', amount: 35000 },
    { label: 'Caution fee', amount: 50000 },
    { label: 'Service charge', amount: 25000 },
    { label: 'Other', amount: 0 },
  ],
} as const

export function formatNaira(amount: number) {
  return `₦${amount.toLocaleString('en-NG')}`
}
