import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'

dotenv.config()

const MONGO_URI = process.env.MONGO_URI!

// Passwords are never stored in this public repo. Set SEED_PASSWORD when running this script.
function seedPassword() {
  const value = process.env.SEED_PASSWORD
  if (!value || value.length < 10) throw new Error('Set SEED_PASSWORD (10+ characters) to run this seed script')
  return value
}

async function seed() {
  await mongoose.connect(MONGO_URI)
  console.log('Connected to MongoDB')

  const User = mongoose.model('User', new mongoose.Schema({
    full_name: String,
    email: String,
    phone: String,
    password: String,
    role: String,
    university: String,
    level: String,
    business_name: String,
    verification_status: String,
    email_verified: Boolean,
    is_active: Boolean,
  }, { timestamps: true }))

  const Listing = mongoose.model('Listing', new mongoose.Schema({
    landlord_id: mongoose.Schema.Types.ObjectId,
    title: String,
    property_type: String,
    address: String,
    nearest_university: String,
    nearest_gate: String,
    transport_cost: Number,
    route_note: String,
    distance_minutes: Number,
    price_per_year: Number,
    agency_fee: Number,
    agreement_fee: Number,
    caution_fee: Number,
    service_charge: Number,
    other_fees: Number,
    total_move_in_cost: Number,
    lister_type: String,
    availability_date: Date,
    min_stay_months: Number,
    rooms_available: Number,
    bathroom_type: String,
    furnishing: String,
    gender_policy: String,
    utilities: [String],
    amenities: [String],
    house_rules: String,
    room_proof: {
      bedroom: Boolean,
      bathroom: Boolean,
      kitchen: Boolean,
      entrance: Boolean,
      water_source: Boolean,
      meter: Boolean,
    },
    photos: [String],
    has_360_tour: Boolean,
    tour_photos: [String],
    tour_url: String,
    status: String,
    views: Number,
    inquiries: Number,
  }, { timestamps: true }))

  async function ensureUser(user: {
    full_name: string
    email: string
    phone: string
    password: string
    role: string
    university?: string
    level?: string
    business_name?: string
    verification_status?: string
  }) {
    const existing = await User.findOne({ email: user.email })
    if (existing) {
      console.log('User already exists:', existing.email)
      return existing
    }

    const hashed = await bcrypt.hash(user.password, 10)
    const created = await User.create({
      ...user,
      password: hashed,
      verification_status: user.verification_status || 'unverified',
      email_verified: true,
      is_active: true,
    })
    console.log('Created user:', created.email)
    return created
  }

  await ensureUser({
    full_name: 'Ada Nwosu',
    email: 'student@spacia.life',
    phone: '08000000011',
    password: seedPassword(),
    role: 'student',
    university: 'UNILAG',
    level: '300',
  })

  await ensureUser({
    full_name: 'Spacia Admin',
    email: 'admin@spacia.life',
    phone: '08000000012',
    password: seedPassword(),
    role: 'admin',
    verification_status: 'verified',
  })

  const landlord = await ensureUser({
    full_name: 'Emeka Okafor',
    email: 'demo.landlord@spacia.ng',
    phone: '08012345678',
    password: seedPassword(),
    role: 'landlord',
    business_name: 'Okafor Student Homes',
    verification_status: 'verified',
  })

  await ensureUser({
    full_name: 'Tolu Martins',
    email: 'agent@spacia.life',
    phone: '08000000013',
    password: seedPassword(),
    role: 'agent',
    business_name: 'Campus Keys Agency',
    verification_status: 'verified',
  })

  const listings = [
    {
      landlord_id: landlord._id,
      title: 'Spacious self-contain - 3 mins from UNILAG Gate 2',
      property_type: 'self_contain',
      address: '14 Abeke Arobieke Street, Akoka, Lagos',
      nearest_university: 'UNILAG',
      nearest_gate: 'Gate 2',
      distance_minutes: 3,
      transport_cost: 0,
      route_note: 'Walk straight from Gate 2 toward Akoka Road; no keke needed.',
      price_per_year: 420000,
      agency_fee: 0,
      agreement_fee: 30000,
      caution_fee: 50000,
      service_charge: 20000,
      other_fees: 0,
      total_move_in_cost: 520000,
      lister_type: 'direct_owner',
      availability_date: new Date('2026-09-01'),
      min_stay_months: 6,
      rooms_available: 2,
      bathroom_type: 'private',
      furnishing: 'semi_furnished',
      gender_policy: 'mixed',
      utilities: ['Electricity', 'Water', 'Waste disposal'],
      amenities: ['WiFi', 'Generator', 'Running water', 'Security'],
      house_rules: 'No loud music after 10pm. No pets. Visitors must leave by 9pm.',
      room_proof: {
        bedroom: true,
        bathroom: true,
        kitchen: true,
        entrance: true,
        water_source: true,
        meter: true,
      },
      photos: [
        'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=1200',
        'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=1200',
        'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1200',
      ],
      has_360_tour: true,
      tour_photos: [],
      tour_url: 'https://my.matterport.com/show/?m=ZSiKaemdtwQ',
      status: 'active',
      views: 47,
      inquiries: 6,
    },
    {
      landlord_id: landlord._id,
      title: 'Clean mini flat with 24hr light - Beside UI Campus',
      property_type: 'mini_flat',
      address: '7 Adeleke Road, Agbowo, Ibadan',
      nearest_university: 'UI',
      nearest_gate: 'Second Gate',
      distance_minutes: 5,
      transport_cost: 200,
      route_note: 'Short bike ride from Second Gate, or 12 minutes walking through Agbowo.',
      price_per_year: 310000,
      agency_fee: 25000,
      agreement_fee: 20000,
      caution_fee: 40000,
      service_charge: 15000,
      other_fees: 0,
      total_move_in_cost: 410000,
      lister_type: 'landlord',
      availability_date: new Date('2026-08-15'),
      min_stay_months: 6,
      rooms_available: 1,
      bathroom_type: 'private',
      furnishing: 'furnished',
      gender_policy: 'female_only',
      utilities: ['Electricity', 'Water'],
      amenities: ['Generator', 'Running water', 'WiFi', 'Parking'],
      house_rules: 'Female tenants only. No male visitors after 8pm.',
      room_proof: {
        bedroom: true,
        bathroom: true,
        kitchen: true,
        entrance: true,
        water_source: true,
        meter: false,
      },
      photos: [
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1200',
        'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=1200',
      ],
      has_360_tour: true,
      tour_photos: ['https://photo-sphere-viewer-data.netlify.app/assets/sphere.jpg'],
      status: 'active',
      views: 23,
      inquiries: 3,
    },
    {
      landlord_id: landlord._id,
      title: 'Affordable single room - walking distance to ABU',
      property_type: 'single_room',
      address: '3 Samaru Road, Zaria',
      nearest_university: 'ABU',
      nearest_gate: 'Samaru Gate',
      distance_minutes: 8,
      transport_cost: 150,
      route_note: 'One short keke ride from Samaru Gate; road is motorable during rainy season.',
      price_per_year: 180000,
      agency_fee: 15000,
      agreement_fee: 10000,
      caution_fee: 20000,
      service_charge: 5000,
      other_fees: 0,
      total_move_in_cost: 230000,
      lister_type: 'agent',
      availability_date: new Date('2026-08-01'),
      min_stay_months: 6,
      rooms_available: 4,
      bathroom_type: 'shared',
      furnishing: 'unfurnished',
      gender_policy: 'male_only',
      utilities: ['Water'],
      amenities: ['Running water', 'Security'],
      house_rules: 'Keep common areas clean. Pay rent 2 weeks early.',
      room_proof: {
        bedroom: true,
        bathroom: false,
        kitchen: false,
        entrance: true,
        water_source: true,
        meter: false,
      },
      photos: ['https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=1200'],
      has_360_tour: false,
      tour_photos: [],
      status: 'active',
      views: 11,
      inquiries: 1,
    },
  ]

  let created = 0
  for (const listing of listings) {
    const exists = await Listing.findOne({ title: listing.title })
    if (!exists) {
      await Listing.create(listing)
      created++
    }
  }

  console.log(`Seeded ${created} listing(s) (${listings.length - created} already existed)`)
  await mongoose.disconnect()
  console.log('Done.')
}

seed().catch((error) => {
  console.error(error)
  process.exit(1)
})
