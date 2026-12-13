import { PHOTOS } from '@/components/landing/content'

export const SF_SECTIONS = [
  { id: 'rooms', label: 'Rooms' },
  { id: 'corner', label: 'Every corner' },
  { id: 'look', label: 'Look inside' },
  { id: 'walk', label: 'Walk' },
  { id: 'cost', label: 'Cost' },
  { id: 'schools', label: 'Schools' },
] as const

export function tag(i: number) {
  return `[${String(i + 1).padStart(2, '0')}]`
}

export function naira(n: number) {
  return `₦${n.toLocaleString('en-NG')}`
}

// Photos the phone in the look-inside section flips through.
export const PHONE_SHOTS = [PHOTOS.bedroom, PHOTOS.livingRoom, PHOTOS.twinRoom, PHOTOS.sharedRoom, PHOTOS.compound]

// Sample walks on a stylised map of UNILAG (viewBox 1600 x 900). Not to scale.
export const WALKS = [
  {
    id: 'akoka',
    room: 'Self-contain',
    area: 'Akoka',
    gate: 'Gate 2',
    minutes: 6,
    metres: 450,
    pin: { x: 640, y: 300 },
    end: { x: 966, y: 330 },
    path: 'M640 300 C720 300 760 250 840 280 S930 330 966 330',
  },
  {
    id: 'yaba',
    room: 'Shared room',
    area: 'Yaba',
    gate: 'Main Gate',
    minutes: 10,
    metres: 800,
    pin: { x: 520, y: 700 },
    end: { x: 1250, y: 574 },
    path: 'M520 700 C700 690 900 640 1050 620 S1200 590 1250 574',
  },
  {
    id: 'bariga',
    room: 'Single room',
    area: 'Bariga',
    gate: 'Gate 1',
    minutes: 12,
    metres: 950,
    pin: { x: 300, y: 420 },
    end: { x: 1010, y: 484 },
    path: 'M300 420 C450 430 560 480 700 470 S900 470 1010 484',
  },
] as const

export type Walk = (typeof WALKS)[number]
