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

const listers = [
  {
    full_name: 'Emeka Okafor',
    email: 'demo.landlord@spacia.ng',
    phone: '08012345678',
    password: seedPassword(),
    role: 'landlord',
    business_name: 'Okafor Student Homes',
    verification_status: 'verified',
  },
  {
    full_name: 'Tolu Martins',
    email: 'agent@spacia.life',
    phone: '08000000013',
    password: seedPassword(),
    role: 'agent',
    business_name: 'Campus Keys Agency',
    verification_status: 'verified',
  },
  {
    full_name: 'Bisi Adewale',
    email: 'bisi.landlord@spacia.ng',
    phone: '08000000021',
    password: seedPassword(),
    role: 'landlord',
    business_name: 'Adewale Campus Rentals',
    verification_status: 'verified',
  },
  {
    full_name: 'Kunle Adebayo',
    email: 'kunle.agent@spacia.ng',
    phone: '08000000022',
    password: seedPassword(),
    role: 'agent',
    business_name: 'Akoka Student Spaces',
    verification_status: 'verified',
  },
]

const photoSets = [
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
  {
    lister: 'demo.landlord@spacia.ng',
    title: 'Spacious self-contain - 3 mins from UNILAG Gate 2',
    property_type: 'self_contain',
    address: '14 Abeke Arobieke Street, Akoka, Lagos',
    nearest_gate: 'Gate 2',
    distance_minutes: 3,
    transport_cost: 0,
    price_per_year: 420000,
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
    photos: photoSets[0],
  },
  {
    lister: 'demo.landlord@spacia.ng',
    title: 'Furnished mini flat near Akoka Road',
    property_type: 'mini_flat',
    address: '22 Akinwunmi Street, Akoka, Lagos',
    nearest_gate: 'Gate 2',
    distance_minutes: 6,
    transport_cost: 150,
    price_per_year: 680000,
    agency_fee: 40000,
    agreement_fee: 50000,
    caution_fee: 80000,
    service_charge: 30000,
    lister_type: 'landlord',
    bathroom_type: 'private',
    furnishing: 'furnished',
    gender_policy: 'mixed',
    rooms_available: 1,
    has_360_tour: true,
    tour_photos: ['https://photo-sphere-viewer-data.netlify.app/assets/sphere.jpg'],
    photos: photoSets[1],
  },
  {
    lister: 'agent@spacia.life',
    title: 'Budget single room around Bariga',
    property_type: 'single_room',
    address: '9 Community Road, Bariga, Lagos',
    nearest_gate: 'Bariga',
    distance_minutes: 13,
    transport_cost: 250,
    price_per_year: 250000,
    agency_fee: 20000,
    agreement_fee: 15000,
    caution_fee: 30000,
    service_charge: 10000,
    lister_type: 'agent',
    bathroom_type: 'shared',
    furnishing: 'unfurnished',
    gender_policy: 'male_only',
    rooms_available: 4,
    photos: photoSets[3],
  },
  {
    lister: 'agent@spacia.life',
    title: 'Female-only self-contain close to Sabo',
    property_type: 'self_contain',
    address: '18 Montgomery Road, Sabo, Yaba, Lagos',
    nearest_gate: 'Yaba',
    distance_minutes: 10,
    transport_cost: 200,
    price_per_year: 520000,
    agency_fee: 35000,
    agreement_fee: 35000,
    caution_fee: 60000,
    service_charge: 25000,
    lister_type: 'agent',
    bathroom_type: 'private',
    furnishing: 'semi_furnished',
    gender_policy: 'female_only',
    rooms_available: 2,
    has_360_tour: true,
    photos: photoSets[2],
  },
  {
    lister: 'bisi.landlord@spacia.ng',
    title: 'Direct-owner room and parlour in Akoka',
    property_type: 'flat',
    address: '5 St Finbarrs College Road, Akoka, Lagos',
    nearest_gate: 'Akoka',
    distance_minutes: 8,
    transport_cost: 150,
    price_per_year: 760000,
    agency_fee: 0,
    agreement_fee: 50000,
    caution_fee: 100000,
    service_charge: 40000,
    lister_type: 'direct_owner',
    bathroom_type: 'private',
    furnishing: 'semi_furnished',
    gender_policy: 'mixed',
    rooms_available: 1,
    has_360_tour: true,
    tour_url: 'https://my.matterport.com/show/?m=ZSiKaemdtwQ',
    photos: photoSets[0],
  },
  {
    lister: 'bisi.landlord@spacia.ng',
    title: 'Clean shared room beside UNILAG First Gate',
    property_type: 'shared_room',
    address: '31 University Road, Akoka, Lagos',
    nearest_gate: 'Gate 1',
    distance_minutes: 4,
    transport_cost: 0,
    price_per_year: 180000,
    agency_fee: 0,
    agreement_fee: 10000,
    caution_fee: 20000,
    service_charge: 8000,
    lister_type: 'direct_owner',
    bathroom_type: 'shared',
    furnishing: 'furnished',
    gender_policy: 'female_only',
    rooms_available: 3,
    photos: photoSets[1],
  },
  {
    lister: 'kunle.agent@spacia.ng',
    title: 'Quiet self-contain around Pako',
    property_type: 'self_contain',
    address: '12 Pako Street, Akoka, Lagos',
    nearest_gate: 'Akoka',
    distance_minutes: 9,
    transport_cost: 200,
    price_per_year: 470000,
    agency_fee: 30000,
    agreement_fee: 30000,
    caution_fee: 50000,
    service_charge: 20000,
    lister_type: 'agent',
    bathroom_type: 'private',
    furnishing: 'unfurnished',
    gender_policy: 'mixed',
    rooms_available: 2,
    photos: photoSets[2],
  },
  {
    lister: 'kunle.agent@spacia.ng',
    title: 'Serviced mini flat near Yaba Tech axis',
    property_type: 'mini_flat',
    address: '44 Hughes Avenue, Yaba, Lagos',
    nearest_gate: 'Yaba',
    distance_minutes: 15,
    transport_cost: 300,
    price_per_year: 850000,
    agency_fee: 60000,
    agreement_fee: 60000,
    caution_fee: 100000,
    service_charge: 80000,
    lister_type: 'agent',
    bathroom_type: 'private',
    furnishing: 'furnished',
    gender_policy: 'mixed',
    rooms_available: 1,
    has_360_tour: true,
    tour_photos: ['https://photo-sphere-viewer-data.netlify.app/assets/sphere.jpg'],
    photos: photoSets[0],
  },
  {
    lister: 'demo.landlord@spacia.ng',
    title: 'Affordable single room at Iwaya',
    property_type: 'single_room',
    address: '16 Iwaya Road, Yaba, Lagos',
    nearest_gate: 'Gate 1',
    distance_minutes: 7,
    transport_cost: 100,
    price_per_year: 220000,
    agency_fee: 0,
    agreement_fee: 15000,
    caution_fee: 25000,
    service_charge: 10000,
    lister_type: 'landlord',
    bathroom_type: 'shared',
    furnishing: 'unfurnished',
    gender_policy: 'male_only',
    rooms_available: 5,
    photos: photoSets[3],
  },
  {
    lister: 'bisi.landlord@spacia.ng',
    title: 'Newly renovated self-contain by Onike',
    property_type: 'self_contain',
    address: '8 Onike Road, Yaba, Lagos',
    nearest_gate: 'Yaba',
    distance_minutes: 12,
    transport_cost: 250,
    price_per_year: 610000,
    agency_fee: 0,
    agreement_fee: 40000,
    caution_fee: 70000,
    service_charge: 25000,
    lister_type: 'direct_owner',
    bathroom_type: 'private',
    furnishing: 'semi_furnished',
    gender_policy: 'mixed',
    rooms_available: 1,
    has_360_tour: true,
    photos: photoSets[2],
  },
  {
    lister: 'kunle.agent@spacia.ng',
    title: 'Male hostel-style rooms near Bariga market',
    property_type: 'single_room',
    address: '27 Ilaje Road, Bariga, Lagos',
    nearest_gate: 'Bariga',
    distance_minutes: 16,
    transport_cost: 300,
    price_per_year: 190000,
    agency_fee: 15000,
    agreement_fee: 10000,
    caution_fee: 20000,
    service_charge: 8000,
    lister_type: 'agent',
    bathroom_type: 'shared',
    furnishing: 'unfurnished',
    gender_policy: 'male_only',
    rooms_available: 6,
    photos: photoSets[1],
  },
  {
    lister: 'agent@spacia.life',
    title: 'Premium mini flat with inverter in Akoka',
    property_type: 'mini_flat',
    address: '3 Shipeolu Street, Akoka, Lagos',
    nearest_gate: 'Gate 2',
    distance_minutes: 5,
    transport_cost: 0,
    price_per_year: 950000,
    agency_fee: 70000,
    agreement_fee: 70000,
    caution_fee: 120000,
    service_charge: 100000,
    lister_type: 'agent',
    bathroom_type: 'private',
    furnishing: 'furnished',
    gender_policy: 'mixed',
    rooms_available: 1,
    has_360_tour: true,
    tour_url: 'https://my.matterport.com/show/?m=ZSiKaemdtwQ',
    photos: photoSets[0],
  },
]

function schema() {
  const User = mongoose.models.User || mongoose.model('User', new mongoose.Schema({
    full_name: String,
    email: { type: String, unique: true, lowercase: true },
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

  const Listing = mongoose.models.Listing || mongoose.model('Listing', new mongoose.Schema({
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
  if (existing) {
    await User.updateOne({ _id: existing._id }, {
      $set: {
        full_name: user.full_name,
        phone: user.phone,
        role: user.role,
        business_name: user.business_name,
        verification_status: user.verification_status,
        email_verified: true,
        is_active: true,
      },
    })
    return User.findById(existing._id)
  }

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

  const listerDocs = new Map()
  for (const lister of listers) {
    const doc = await ensureUser(User, lister)
    listerDocs.set(lister.email, doc)
  }

  let created = 0
  let updated = 0
  for (const listing of listings) {
    const lister = listerDocs.get(listing.lister)
    const body = {
      ...listing,
      landlord_id: lister._id,
      nearest_university: 'UNILAG',
      other_fees: listing.other_fees || 0,
      total_move_in_cost: moveInCost(listing),
      availability_date: new Date('2026-08-15'),
      min_stay_months: 6,
      utilities: ['Electricity', 'Water', 'Waste disposal'],
      amenities: ['Running water', 'Security', 'Generator'],
      house_rules: 'Confirm availability on Spacia before visiting. Keep shared areas clean and respect quiet hours.',
      room_proof: {
        bedroom: true,
        bathroom: listing.bathroom_type === 'private',
        kitchen: listing.property_type !== 'single_room' && listing.property_type !== 'shared_room',
        entrance: true,
        water_source: true,
        meter: listing.lister_type === 'direct_owner',
      },
      has_360_tour: Boolean(listing.has_360_tour),
      tour_photos: listing.tour_photos || [],
      status: 'active',
      views: listing.views || Math.floor(Math.random() * 80) + 15,
      inquiries: listing.inquiries || Math.floor(Math.random() * 12) + 1,
      availability_confirmed_at: new Date(),
      proof_verified: listing.lister_type === 'direct_owner',
    }
    delete body.lister

    const result = await Listing.updateOne(
      { title: listing.title },
      { $set: body },
      { upsert: true }
    )
    if (result.upsertedCount) created += 1
    else updated += 1
  }

  console.log(`Pilot seed complete. Created ${created}, updated ${updated}.`)
  await mongoose.disconnect()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
