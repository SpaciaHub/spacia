import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'

dotenv.config()

async function main() {
  await mongoose.connect(process.env.MONGO_URI!)

  const User = mongoose.model('User', new mongoose.Schema({
    full_name: String,
    email: { type: String, unique: true },
    phone: String,
    password: String,
    role: String,
    email_verified: Boolean,
    is_active: Boolean,
    verification_status: String,
    saved_listings: Array,
  }))

  const existing = await User.findOne({ email: 'admin@spacia.com' })
  if (existing) {
    console.log('Admin already exists')
    process.exit(0)
  }

  const hashed = await bcrypt.hash('Admin@1234', 12)
  await User.create({
    full_name: 'Spacia Admin',
    email: 'admin@spacia.com',
    phone: '08000000000',
    password: hashed,
    role: 'admin',
    email_verified: true,
    is_active: true,
    verification_status: 'verified',
    saved_listings: [],
  })

  console.log('Admin created — email: admin@spacia.com  password: Admin@1234')
  process.exit(0)
}

main().catch((err) => { console.error(err); process.exit(1) })
