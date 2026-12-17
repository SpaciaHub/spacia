import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import User from '../models/User'

export interface AuthRequest extends Request {
  user?: { id: string; role: string; email?: string }
}

export async function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) return res.status(401).json({ message: 'Unauthorized' })

  let decoded: { id: string; version?: number }
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET!) as typeof decoded
  } catch {
    return res.status(401).json({ message: 'Invalid token' })
  }

  try {
    // Re-read the account so suspensions and role changes take effect immediately,
    // not only when the 7-day token expires.
    const user = await User.findById(decoded.id).select('role email is_active session_version')
    if (!user || (decoded.version ?? 0) !== user.session_version) {
      return res.status(401).json({ message: 'Please sign in again' })
    }
    if (!user.is_active) return res.status(403).json({ message: 'Account suspended' })
    req.user = { id: String(user._id), role: user.role, email: user.email }
    next()
  } catch (err) {
    next(err)
  }
}

export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden' })
    }
    next()
  }
}
