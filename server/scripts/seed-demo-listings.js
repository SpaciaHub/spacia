// Seeds 2 demo listings directly into MongoDB using hosted image URLs.
// This bypasses the photo-upload flow entirely, so it works regardless of
// the Cloudinary upload issue. Run: node scripts/seed-demo-listings.js
const path = require('path')
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const dotenv = require('dotenv')

// Passwords are never stored in this public repo. Set SEED_PASSWORD when running this script.
function seedPassword() {
  if (!process.env.SEED_PASSWORD || process.env.SEED_PASSWORD.length < 10) {
    throw new Error('Set SEED_PASSWORD (10+ characters) to run this seed script')
  }
  return process.env.SEED_PASSWORD
}


dotenv.config({ path: path.resolve(__dirname, '../.env') })

const demoLister = {
  full_name: 'Demo Landlord',
  email: 'demo.landlord@spacia.ng',
  phone: '08012345678',
  password: seedPassword(),
  role: 'landlord',
  business_name: 'Spacia Demo Homes',
  verification_status: 'verified',
}

const listings = [
  {
    title: 'Demo: Modern self-contain — 4 mins to UNILAG Gate 2',
    property_type: 'self_contain',
    address: '10 Akoka Road, Akoka, Lagos',
    nearest_gate: 'Gate 2',
    distance_minutes: 4,
    transport_cost: 0,
    price_per_year: 450000,
    agency_fee: 0,
    agreement_fee: 30000,
    caution_fee: 50000,
    service_charge: 20000,
    lister_type: 'direct_owner',
    bathroom_type: 'private',
    furnishing: 'semi_furnished',
    gender_policy: 'mixed',
    rooms_available: 2,
    has_360_tour: true,
    tour_url: 'https://my.matterport.com/show/?m=ZSiKaemdtwQ',
    photos: [
      'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=1200',
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=1200',
      'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1200',
    ],
  },
  {
    title: 'Demo: Furnished mini flat near Yaba Tech',
    property_type: 'mini_flat',
    address: '44 Hughes Avenue, Yaba, Lagos',
    nearest_gate: 'Yaba',
    distance_minutes: 9,
    transport_cost: 200,
    price_per_year: 720000,
    agency_fee: 40000,
    agreement_fee: 50000,
    caution_fee: 80000,
    service_charge: 30000,
    lister_type: 'landlord',
    bathroom_type: 'private',
    furnishing: 'furnished',
    gender_policy: 'mixed',
    rooms_available: 1,
    has_360_tour: false,
    photos: [
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1200',
      'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=1200',
      'https://images.unsplash.com/photo-1560448075-bb485b067938?w=1200',
    ],
  },
]

function schema() {
  const User = mongoose.models.User || mongoose.model('User', new mongoose.Schema({
    full_name: String,
    email: { type: String, unique: true, lowercase: true },
    phone: String,
    password: String,
    role: String,
    business_name: String,
    verification_status: String,
    email_verified: Boolean,
    is_active: Boolean,
  }, { timestamps: true }))

  const Listing = mongoose.models.Listing || mongoose.model('Listing', new mongoose.Schema({
    landlord_id: mongoose.Schema.Types.ObjectId,
    title: String,
    property_type: String,
    address: String,
    nearest_university: String,
    nearest_gate: String,
    transport_cost: Number,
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
    availability_confirmed_at: Date,
    proof_verified: Boolean,
  }, { timestamps: true }))

  return { User, Listing }
}

function moveInCost(listing) {
  return ['price_per_year', 'agency_fee', 'agreement_fee', 'caution_fee', 'service_charge', 'other_fees']
    .reduce((sum, key) => sum + (listing[key] || 0), 0)
}

async function ensureUser(User, user) {
  const existing = await User.findOne({ email: user.email })
  if (existing) return existing
  return User.create({
    ...user,
    password: await bcrypt.hash(user.password, 10),
    email_verified: true,
    is_active: true,
  })
}

async function main() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required')

  await mongoose.connect(process.env.MONGO_URI)
  const { User, Listing } = schema()

  const lister = await ensureUser(User, demoLister)

  let created = 0
  let updated = 0
  for (const listing of listings) {
    const body = {
      ...listing,
      landlord_id: lister._id,
      nearest_university: 'UNILAG',
      other_fees: 0,
      total_move_in_cost: moveInCost(listing),
      availability_date: new Date('2026-09-01'),
      min_stay_months: 6,
      utilities: ['Electricity', 'Water', 'Waste disposal'],
      amenities: ['Running water', 'Security', 'Generator'],
      house_rules: 'Confirm availability on Spacia before visiting. Keep shared areas clean and respect quiet hours.',
      room_proof: {
        bedroom: true,
        bathroom: listing.bathroom_type === 'private',
        kitchen: true,
        entrance: true,
        water_source: true,
        meter: listing.lister_type === 'direct_owner',
      },
      has_360_tour: Boolean(listing.has_360_tour),
      tour_photos: [],
      status: 'active',
      views: Math.floor(Math.random() * 80) + 15,
      inquiries: Math.floor(Math.random() * 12) + 1,
      availability_confirmed_at: new Date(),
      proof_verified: listing.lister_type === 'direct_owner',
    }

    const result = await Listing.updateOne(
      { title: listing.title },
      { $set: body },
      { upsert: true }
    )
    if (result.upsertedCount) created += 1
    else updated += 1
  }

  console.log(`Demo seed complete. Created ${created}, updated ${updated}.`)
  await mongoose.disconnect()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
