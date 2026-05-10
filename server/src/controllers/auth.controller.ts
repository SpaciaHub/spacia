import { Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import User from '../models/User'

function signToken(id: string, role: string) {
  return jwt.sign({ id, role }, process.env.JWT_SECRET!, { expiresIn: '7d' })
}

export async function signup(req: Request, res: Response) {
  try {
    const { full_name, email, phone, password, role, university, level, business_name } = req.body

    const existing = await User.findOne({ email })
    if (existing) return res.status(400).json({ message: 'Email already in use' })

    const hashed = await bcrypt.hash(password, 12)
    const user = await User.create({
      full_name, email, phone, password: hashed, role,
      university, level, business_name,
    })

    const token = signToken(user.id, user.role)
    res.status(201).json({ token, user: { id: user.id, full_name, email, role } })
  } catch (err) {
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

    const token = signToken(user.id, user.role)
    res.json({ token, user: { id: user.id, full_name: user.full_name, email, role: user.role } })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function getMe(req: Request, res: Response) {
  try {
    const user = await User.findById((req as any).user.id).select('-password')
    res.json(user)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}
