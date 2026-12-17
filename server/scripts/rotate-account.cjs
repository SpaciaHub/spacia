// Target exactly one known account. Supply the new password through the
// process environment only. Never log credentials or accept them as CLI args.
require('dotenv').config()
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const User = require('../dist/models/User').default

async function rotate() {
  const email = process.env.ROTATE_EMAIL?.trim().toLowerCase()
  const password = process.env.ROTATE_PASSWORD
  const role = process.env.ROTATE_ROLE
  if (!email || !role || !password || password.length < 16 || Buffer.byteLength(password) > 72) {
    throw new Error('Invalid rotation configuration')
  }
  await mongoose.connect(process.env.MONGO_URI, { autoIndex: false, autoCreate: false })
  const result = await User.updateOne({ email, role }, {
    $set: { password: await bcrypt.hash(password, 12) },
    $inc: { session_version: 1 },
    $unset: { password_reset_token: 1, password_reset_expires: 1 },
  })
  if (result.matchedCount !== 1) throw new Error('Account not found')
  console.log('Password changed and sessions revoked.')
}

rotate().catch(err => {
  console.error('Rotation failed. Check the account, role and connection.', err.name)
  process.exitCode = 1
}).finally(() => mongoose.disconnect())
