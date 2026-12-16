import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import Listing from '../models/Listing'
import User from '../models/User'

const listers = [
  {
    full_name: 'Emeka Okafor',
    email: 'demo.landlord@spacia.ng',
    phone: '08012345678',
    role: 'landlord',
    business_name: 'Okafor Student Homes',
  },
  {
    full_name: 'Tolu Martins',
    email: 'agent@spacia.life',
    phone: '08000000013',
    role: 'agent',
    business_name: 'Campus Keys Agency',
  },
  {
    full_name: 'Bisi Adewale',
    email: 'bisi.landlord@spacia.ng',
    phone: '08000000021',
    role: 'landlord',
    business_name: 'Adewale Campus Rentals',
  },
  {
    full_name: 'Kunle Adebayo',
    email: 'kunle.agent@spacia.ng',
    phone: '08000000022',
    role: 'agent',
    business_name: 'Akoka Student Spaces',
  },
]

const photos = [
  [
    'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=1200',
    'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=1200',
    'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1200',
  ],
  [
    'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1200',
    'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=1200',
    'https://images.unsplash.com/photo-1560448075-bb485b067938?w=1200',
  ],
  [
    'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1200',
    'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1200',
    'https://images.unsplash.com/photo-1554995207-c18c203602cb?w=1200',
  ],
  [
    'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=1200',
    'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=1200',
    'https://images.unsplash.com/photo-1560185127-6ed189bf02f4?w=1200',
  ],
]

const listings = [
  ['demo.landlord@spacia.ng', 'Spacious self-contain - 3 mins from UNILAG Gate 2', 'self_contain', '14 Abeke Arobieke Street, Akoka, Lagos', 'Gate 2', 3, 0, 420000, 0, 30000, 50000, 20000, 'direct_owner', 'private', 'semi_furnished', 'mixed', 2, true, 0],
  ['demo.landlord@spacia.ng', 'Furnished mini flat near Akoka Road', 'mini_flat', '22 Akinwunmi Street, Akoka, Lagos', 'Gate 2', 6, 150, 680000, 40000, 50000, 80000, 30000, 'landlord', 'private', 'furnished', 'mixed', 1, true, 1],
  ['agent@spacia.life', 'Budget single room around Bariga', 'single_room', '9 Community Road, Bariga, Lagos', 'Bariga', 13, 250, 250000, 20000, 15000, 30000, 10000, 'agent', 'shared', 'unfurnished', 'male_only', 4, false, 3],
  ['agent@spacia.life', 'Female-only self-contain close to Sabo', 'self_contain', '18 Montgomery Road, Sabo, Yaba, Lagos', 'Yaba', 10, 200, 520000, 35000, 35000, 60000, 25000, 'agent', 'private', 'semi_furnished', 'female_only', 2, true, 2],
  ['bisi.landlord@spacia.ng', 'Direct-owner room and parlour in Akoka', 'flat', '5 St Finbarrs College Road, Akoka, Lagos', 'Akoka', 8, 150, 760000, 0, 50000, 100000, 40000, 'direct_owner', 'private', 'semi_furnished', 'mixed', 1, true, 0],
  ['bisi.landlord@spacia.ng', 'Clean shared room beside UNILAG First Gate', 'shared_room', '31 University Road, Akoka, Lagos', 'Gate 1', 4, 0, 180000, 0, 10000, 20000, 8000, 'direct_owner', 'shared', 'furnished', 'female_only', 3, false, 1],
  ['kunle.agent@spacia.ng', 'Quiet self-contain around Pako', 'self_contain', '12 Pako Street, Akoka, Lagos', 'Akoka', 9, 200, 470000, 30000, 30000, 50000, 20000, 'agent', 'private', 'unfurnished', 'mixed', 2, false, 2],
  ['kunle.agent@spacia.ng', 'Serviced mini flat near Yaba Tech axis', 'mini_flat', '44 Hughes Avenue, Yaba, Lagos', 'Yaba', 15, 300, 850000, 60000, 60000, 100000, 80000, 'agent', 'private', 'furnished', 'mixed', 1, true, 0],
  ['demo.landlord@spacia.ng', 'Affordable single room at Iwaya', 'single_room', '16 Iwaya Road, Yaba, Lagos', 'Gate 1', 7, 100, 220000, 0, 15000, 25000, 10000, 'landlord', 'shared', 'unfurnished', 'male_only', 5, false, 3],
  ['bisi.landlord@spacia.ng', 'Newly renovated self-contain by Onike', 'self_contain', '8 Onike Road, Yaba, Lagos', 'Yaba', 12, 250, 610000, 0, 40000, 70000, 25000, 'direct_owner', 'private', 'semi_furnished', 'mixed', 1, true, 2],
  ['kunle.agent@spacia.ng', 'Male hostel-style rooms near Bariga market', 'single_room', '27 Ilaje Road, Bariga, Lagos', 'Bariga', 16, 300, 190000, 15000, 10000, 20000, 8000, 'agent', 'shared', 'unfurnished', 'male_only', 6, false, 1],
  ['agent@spacia.life', 'Premium mini flat with inverter in Akoka', 'mini_flat', '3 Shipeolu Street, Akoka, Lagos', 'Gate 2', 5, 0, 950000, 70000, 70000, 120000, 100000, 'agent', 'private', 'furnished', 'mixed', 1, true, 0],
] as const

async function ensureLister(user: typeof listers[number]) {
  const existing = await User.findOne({ email: user.email })
  const update = {
    full_name: user.full_name,
    phone: user.phone,
    role: user.role,
    business_name: user.business_name,
    verification_status: 'verified',
    email_verified: true,
    is_active: true,
  }
  if (existing) {
    return User.findByIdAndUpdate(existing._id, update, { new: true })
  }
  return User.create({
    ...update,
    email: user.email,
    // No shared password in this public repo: set PILOT_SEED_PASSWORD, otherwise the account
    // gets a random password and the owner uses Forgot password to sign in.
    password: await bcrypt.hash(process.env.PILOT_SEED_PASSWORD || crypto.randomBytes(24).toString('hex'), 10),
  })
}

export async function seedPilotListings() {
  const listerMap = new Map()
  for (const lister of listers) {
    const doc = await ensureLister(lister)
    listerMap.set(lister.email, doc)
  }

  let created = 0
  let updated = 0
  for (const item of listings) {
    const [
      email, title, property_type, address, nearest_gate, distance_minutes, transport_cost,
      price_per_year, agency_fee, agreement_fee, caution_fee, service_charge, lister_type,
      bathroom_type, furnishing, gender_policy, rooms_available, has_360_tour, photoIndex,
    ] = item
    const total_move_in_cost = price_per_year + agency_fee + agreement_fee + caution_fee + service_charge
    const lister = listerMap.get(email)
    const result = await Listing.updateOne(
      { title },
      {
        $set: {
          landlord_id: lister._id,
          title,
          property_type,
          address,
          nearest_university: 'UNILAG',
          nearest_gate,
          distance_minutes,
          transport_cost,
          route_note: `${distance_minutes} minutes from ${nearest_gate}; confirm route in chat before visiting.`,
          price_per_year,
          agency_fee,
          agreement_fee,
          caution_fee,
          service_charge,
          other_fees: 0,
          total_move_in_cost,
          lister_type,
          availability_date: new Date('2026-08-15'),
          min_stay_months: 6,
          rooms_available,
          bathroom_type,
          furnishing,
          gender_policy,
          utilities: ['Electricity', 'Water', 'Waste disposal'],
          amenities: ['Running water', 'Security', 'Generator'],
          house_rules: 'Confirm availability on Spacia before visiting. Keep shared areas clean and respect quiet hours.',
          room_proof: {
            bedroom: true,
            bathroom: bathroom_type === 'private',
            kitchen: property_type !== 'single_room' && property_type !== 'shared_room',
            entrance: true,
            water_source: true,
            meter: lister_type === 'direct_owner',
          },
          photos: photos[photoIndex],
          has_360_tour,
          tour_photos: has_360_tour ? ['https://photo-sphere-viewer-data.netlify.app/assets/sphere.jpg'] : [],
          tour_url: has_360_tour && photoIndex === 0 ? 'https://my.matterport.com/show/?m=ZSiKaemdtwQ' : '',
          status: 'active',
          views: 25 + photoIndex * 7,
          inquiries: 2 + photoIndex,
          availability_confirmed_at: new Date(),
          proof_verified: lister_type === 'direct_owner',
          visited_by_spacia: lister_type === 'direct_owner',
          is_demo: true,
          suspicious: false,
        },
      },
      { upsert: true }
    )
    if (result.upsertedCount) created += 1
    else updated += 1
  }

  return { created, updated, total: listings.length, listers: listers.length }
}
