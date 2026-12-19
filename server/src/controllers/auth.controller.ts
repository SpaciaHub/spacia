import { directory, identify } from '../services/schools'
import { Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import { Types } from 'mongoose'
import User from '../models/User'
import { sendVerificationEmail, sendWelcomeEmail, sendPasswordResetEmail } from '../services/email.service'
import { AuthRequest } from '../middleware/auth'

const SIGNUP_ROLES = ['student', 'landlord', 'agent']

function normalizeEmail(email: unknown) {
  return typeof email === 'string' ? email.trim().toLowerCase() : ''
}

function signToken(id: string, role: string, email: string, version = 0) {
  return jwt.sign({ id, role, email, version }, process.env.JWT_SECRET!, { expiresIn: '7d' })
}

async function attemptVerificationEmail(email: string, name: string, token: string) {
  let timer: NodeJS.Timeout | undefined
  try {
    return await Promise.race([
      sendVerificationEmail(email, name, token).then(() => 'accepted'),
      new Promise<string>(resolve => { timer = setTimeout(() => resolve('unconfirmed'), 6000) }),
    ])
  } catch {
    console.warn('[email] verification not sent')
    return 'unconfirmed'
  } finally {
    clearTimeout(timer)
  }
}

export async function signup(req: Request, res: Response) {
  try {
    const { full_name, phone, password, role, university, level, business_name } = req.body
    const email = normalizeEmail(req.body.email)

    // Admin accounts are created with scripts/create-admin, never through public signup.
    if (!SIGNUP_ROLES.includes(role)) {
      return res.status(400).json({ message: 'Choose student, landlord or agent' })
    }
    if (!email || typeof full_name !== 'string' || !full_name.trim()) {
      return res.status(400).json({ message: 'Name and email are required' })
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' })
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof phone !== 'string' || !phone.trim()) {
      return res.status(400).json({ message: 'Enter a valid email and phone number.' })
    }
    const campus = university ? identify(await directory(), String(university)) : undefined
    if (university && !campus) return res.status(400).json({ message: 'Select a school or skip for now.' })
    const existing = await User.findOne({ email })
    if (existing) return res.status(400).json({ message: 'Email already in use' })

    const hashed = await bcrypt.hash(password, 12)
    const email_verification_token = crypto.randomBytes(32).toString('hex')

    const _id = new Types.ObjectId()
    const token = signToken(String(_id), role, email)
    const user = await User.create({
      _id,
      full_name, email, phone, password: hashed, role,
      university: campus?.code, level, business_name,
      email_verification_token, email_verification_expires: new Date(Date.now() + 86400000),
    })

    // Account creation has committed. A provider timeout must not prompt a second signup.
    const verification_email = await attemptVerificationEmail(email, full_name, email_verification_token)
    res.status(201).json({ token, user: { id: user.id, full_name, email, role }, verification_email })
  } catch (err) {
    if ((err as { code?: number }).code === 11000) return res.status(409).json({ message: 'Email already in use' })
    console.error('[auth] signup failed')
    res.status(500).json({ message: 'Server error' })
  }
}

export async function verifyEmail(req: Request, res: Response) {
  try {
    const { token } = req.query
    if (typeof token !== 'string' || !token) return res.status(400).json({ message: 'Invalid or expired link' })

    const user = await User.findOneAndUpdate({
      email_verification_token: token, is_active: true, email_verified: false,
      $or: [{ email_verification_expires: { $gt: new Date() } },
        { email_verification_expires: { $exists: false }, createdAt: { $gt: new Date(Date.now() - 86400000) } }],
    }, { $set: { email_verified: true }, $unset: { email_verification_token: 1, email_verification_expires: 1 } })
    if (!user) return res.status(400).json({ message: 'Invalid or expired link' })

    sendWelcomeEmail(user.email, user.full_name, user.role).catch(() => {})

    res.json({ message: 'Email verified' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function resendVerification(req: AuthRequest, res: Response) {
  const user = await User.findById(req.user!.id)
  if (!user || user.email_verified) return res.status(409).json({ message: 'Email already verified.' })
  const fresh = user.email_verification_expires && user.email_verification_expires.getTime() > Date.now() + 300000
  const token = fresh && user.email_verification_token ? user.email_verification_token : crypto.randomBytes(32).toString('hex')
  if (user.email_verification_token !== token) {
    const update = await User.updateOne({ _id: user._id, email_verified: false, email_verification_token: user.email_verification_token ?? null },
      { email_verification_token: token, email_verification_expires: new Date(Date.now() + 86400000) })
    if (!update.matchedCount) return res.status(409).json({ message: 'Email verification changed. Please refresh.' })
  }
  if (await attemptVerificationEmail(user.email, user.full_name, token) !== 'accepted') {
    return res.status(503).json({ message: 'We could not confirm sending. Please try again later.' })
  }
  return res.json({ message: 'Check your email for a verification link.' })
}

export async function login(req: Request, res: Response) {
  try {
    const email = normalizeEmail(req.body.email)
    const { password } = req.body
    if (!email || typeof password !== 'string') return res.status(400).json({ message: 'Invalid credentials' })

    const user = await User.findOne({ email })
    if (!user) return res.status(400).json({ message: 'Invalid credentials' })

    const match = await bcrypt.compare(password, user.password)
    if (!match) return res.status(400).json({ message: 'Invalid credentials' })

    if (!user.is_active) return res.status(403).json({ message: 'Account suspended' })

    const token = signToken(user.id, user.role, user.email, user.session_version)
    res.json({
      token,
      user: { id: user.id, full_name: user.full_name, email, role: user.role, email_verified: user.email_verified },
    })
  } catch (err) {
    console.error('[auth] login failed:', err)
    res.status(500).json({ message: 'Server error' })
  }
}

export async function forgotPassword(req: Request, res: Response) {
  try {
    const email = normalizeEmail(req.body.email)
    if (!email) return res.json({ message: 'If that email exists, a reset link has been sent' })
    const user = await User.findOne({ email })
    // Always respond OK so we don't leak whether the email exists
    if (!user) return res.json({ message: 'If that email exists, a reset link has been sent' })

    const token = crypto.randomBytes(32).toString('hex')
    user.password_reset_token = token
    user.password_reset_expires = new Date(Date.now() + 60 * 60 * 1000) // 1 hour
    await user.save()

    sendPasswordResetEmail(user.email, user.full_name, token).catch(() => {})
    res.json({ message: 'If that email exists, a reset link has been sent' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function resetPassword(req: Request, res: Response) {
  try {
    const { token, password } = req.body
    if (typeof token !== 'string' || !token) {
      return res.status(400).json({ message: 'Reset link is invalid or has expired' })
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' })
    }
    const user = await User.findOneAndUpdate({
      password_reset_token: token,
      password_reset_expires: { $gt: new Date() },
    }, {
      $set: { password: await bcrypt.hash(password, 12) },
      $unset: { password_reset_token: 1, password_reset_expires: 1 },
      $inc: { session_version: 1 },
    })
    if (!user) return res.status(400).json({ message: 'Reset link is invalid or has expired' })

    res.json({ message: 'Password reset successfully' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function getMe(req: AuthRequest, res: Response) {
  try {
    const user = await User.findById(req.user!.id).select('-password -email_verification_token -password_reset_token -password_reset_expires -payout_recipient_code -nin -verification_docs -bank_account_number -bank_account_name')
    res.json(user)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}
