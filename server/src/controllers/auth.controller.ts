import { Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import User from '../models/User'
import { sendVerificationEmail, sendWelcomeEmail, sendPasswordResetEmail } from '../services/email.service'
import { AuthRequest } from '../middleware/auth'

function signToken(id: string, role: string, email: string) {
  return jwt.sign({ id, role, email }, process.env.JWT_SECRET!, { expiresIn: '7d' })
}

export async function signup(req: Request, res: Response) {
  try {
    const { full_name, email, phone, password, role, university, level, business_name } = req.body

    const existing = await User.findOne({ email })
    if (existing) return res.status(400).json({ message: 'Email already in use' })

    const hashed = await bcrypt.hash(password, 12)
    const email_verification_token = crypto.randomBytes(32).toString('hex')

    const user = await User.create({
      full_name, email, phone, password: hashed, role,
      university, level, business_name,
      email_verification_token,
    })

    // Send verification email (non-blocking)
    sendVerificationEmail(email, full_name, email_verification_token).catch(() => {})

    const token = signToken(user.id, user.role, email)
    res.status(201).json({ token, user: { id: user.id, full_name, email, role } })
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function verifyEmail(req: Request, res: Response) {
  try {
    const { token } = req.query

    const user = await User.findOne({ email_verification_token: token })
    if (!user) return res.status(400).json({ message: 'Invalid or expired link' })

    user.email_verified = true
    user.email_verification_token = undefined
    await user.save()

    sendWelcomeEmail(user.email, user.full_name).catch(() => {})

    res.json({ message: 'Email verified' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body

    const user = await User.findOne({ email })
    if (!user) return res.status(400).json({ message: 'Invalid credentials' })

    const match = await bcrypt.compare(password, user.password)
    if (!match) return res.status(400).json({ message: 'Invalid credentials' })

    if (!user.is_active) return res.status(403).json({ message: 'Account suspended' })

    const token = signToken(user.id, user.role, user.email)
    res.json({
      token,
      user: { id: user.id, full_name: user.full_name, email, role: user.role, email_verified: user.email_verified },
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function forgotPassword(req: Request, res: Response) {
  try {
    const { email } = req.body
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
    const user = await User.findOne({
      password_reset_token: token,
      password_reset_expires: { $gt: new Date() },
    })
    if (!user) return res.status(400).json({ message: 'Reset link is invalid or has expired' })

    user.password = await bcrypt.hash(password, 12)
    user.password_reset_token = undefined
    user.password_reset_expires = undefined
    await user.save()

    res.json({ message: 'Password reset successfully' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function getMe(req: AuthRequest, res: Response) {
  try {
    const user = await User.findById(req.user!.id).select('-password -email_verification_token')
    res.json(user)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}
