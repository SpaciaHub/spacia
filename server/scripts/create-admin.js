const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
require('dotenv').config()

const UserSchema = new mongoose.Schema({
  full_name: String,
  email: { type: String, unique: true },
  phone: String,
  password: String,
  role: String,
  email_verified: Boolean,
  is_active: Boolean,
  verification_status: String,
  saved_listings: Array,
}, { timestamps: true })

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
  const adminPassword = process.env.ADMIN_PASSWORD || ''
  if (!adminEmail || adminPassword.length < 12) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters) to create an admin')
  }
  await mongoose.connect(process.env.MONGO_URI)
  console.log('Connected to MongoDB')

  const User = mongoose.model('User', UserSchema)

  const existing = await User.findOne({ email: adminEmail })
  if (existing) {
    console.log('Admin already exists')
    process.exit(0)
  }

  const hashed = await bcrypt.hash(adminPassword, 12)
  await User.create({
    full_name: 'Spacia Admin',
    email: adminEmail,
    phone: '08000000000',
    password: hashed,
    role: 'admin',
    email_verified: true,
    is_active: true,
    verification_status: 'verified',
    saved_listings: [],
  })

  console.log('✓ Admin created')
  console.log(`  Email:    ${adminEmail}`)
  process.exit(0)
}

main().catch((err) => { console.error(err); process.exit(1) })
