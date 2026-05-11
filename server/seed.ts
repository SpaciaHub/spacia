import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'

dotenv.config()

const MONGO_URI = process.env.MONGO_URI!

async function seed() {
  await mongoose.connect(MONGO_URI)
  console.log('Connected to MongoDB')

  const User = mongoose.model('User', new mongoose.Schema({
    full_name: String, email: String, phone: String, password: String,
    role: String, verification_status: String, email_verified: Boolean, is_active: Boolean,
  }, { timestamps: true }))

  const Listing = mongoose.model('Listing', new mongoose.Schema({
    landlord_id: mongoose.Schema.Types.ObjectId,
    title: String, property_type: String, address: String,
    nearest_university: String, distance_minutes: Number,
    price_per_year: Number, availability_date: Date,
    min_stay_months: Number, rooms_available: Number,
    bathroom_type: String, furnishing: String, gender_policy: String,
    amenities: [String], house_rules: String,
    photos: [String], has_360_tour: Boolean,
    tour_photos: [String], status: String,
    views: Number, inquiries: Number,
  }, { timestamps: true }))

  // Create landlord
  const existing = await User.findOne({ email: 'demo.landlord@spacia.ng' })
  let landlord = existing

  if (!landlord) {
    const hashed = await bcrypt.hash('password123', 10)
    landlord = await User.create({
      full_name: 'Emeka Okafor',
      email: 'demo.landlord@spacia.ng',
      phone: '08012345678',
      password: hashed,
      role: 'landlord',
      verification_status: 'verified',
      email_verified: true,
      is_active: true,
    })
    console.log('Created landlord:', landlord.email)
  } else {
    console.log('Landlord already exists:', landlord.email)
  }

  // Seed listings
  const listings = [
    {
      landlord_id: landlord._id,
      title: 'Spacious self-contain — 3 mins from UNILAG Gate 2',
      property_type: 'self_contain',
      address: '14 Abeke Arobieke Street, Akoka, Lagos',
      nearest_university: 'UNILAG',
      distance_minutes: 3,
      price_per_year: 420000,
      availability_date: new Date('2025-09-01'),
      min_stay_months: 6,
      rooms_available: 2,
      bathroom_type: 'private',
      furnishing: 'semi_furnished',
      gender_policy: 'mixed',
      amenities: ['WiFi', 'Generator', 'Running water', 'Security'],
      house_rules: 'No loud music after 10pm. No pets. Visitors must leave by 9pm.',
      photos: [
        'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800',
        'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800',
        'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800',
      ],
      has_360_tour: true,
      tour_photos: [
        'https://photo-sphere-viewer-data.netlify.app/assets/sphere.jpg',
        'https://photo-sphere-viewer-data.netlify.app/assets/sphere-small.jpg',
      ],
      status: 'active',
      views: 47,
      inquiries: 6,
    },
    {
      landlord_id: landlord._id,
      title: 'Clean mini flat with 24hr light — Beside UI Campus',
      property_type: 'mini_flat',
      address: '7 Adeleke Road, Agbowo, Ibadan',
      nearest_university: 'UI',
      distance_minutes: 5,
      price_per_year: 310000,
      availability_date: new Date('2025-08-15'),
      min_stay_months: 6,
      rooms_available: 1,
      bathroom_type: 'private',
      furnishing: 'furnished',
      gender_policy: 'female_only',
      amenities: ['Generator', 'Running water', 'WiFi', 'Parking'],
      house_rules: 'Female tenants only. No male visitors after 8pm.',
      photos: [
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800',
        'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=800',
      ],
      has_360_tour: true,
      tour_photos: [
        'https://photo-sphere-viewer-data.netlify.app/assets/sphere.jpg',
      ],
      status: 'active',
      views: 23,
      inquiries: 3,
    },
    {
      landlord_id: landlord._id,
      title: 'Affordable single room — walking distance to ABU',
      property_type: 'single_room',
      address: '3 Samaru Road, Zaria',
      nearest_university: 'ABU',
      distance_minutes: 8,
      price_per_year: 180000,
      availability_date: new Date('2025-08-01'),
      min_stay_months: 6,
      rooms_available: 4,
      bathroom_type: 'shared',
      furnishing: 'unfurnished',
      gender_policy: 'male_only',
      amenities: ['Running water', 'Security'],
      house_rules: 'Keep common areas clean. Pay rent 2 weeks early.',
      photos: [
        'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=800',
      ],
      has_360_tour: false,
      tour_photos: [],
      status: 'active',
      views: 11,
      inquiries: 1,
    },
  ]

  let created = 0
  for (const l of listings) {
    const exists = await Listing.findOne({ title: l.title })
    if (!exists) {
      await Listing.create(l)
      created++
    }
  }

  console.log(`Seeded ${created} listing(s) (${listings.length - created} already existed)`)
  await mongoose.disconnect()
  console.log('Done.')
}

seed().catch((e) => { console.error(e); process.exit(1) })
