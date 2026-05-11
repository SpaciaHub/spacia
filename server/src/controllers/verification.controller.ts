import { Response } from 'express'
import User from '../models/User'
import { AuthRequest } from '../middleware/auth'

export async function submitVerification(req: AuthRequest, res: Response) {
  try {
    const { nin, cac_number, verification_docs } = req.body

    const user = await User.findById(req.user!.id)
    if (!user) return res.status(404).json({ message: 'User not found' })

    if (user.verification_status === 'verified') {
      return res.status(400).json({ message: 'Already verified' })
    }

    user.nin = nin
    user.cac_number = cac_number
    user.verification_docs = verification_docs
    user.verification_status = 'pending'
    await user.save()

    res.json({ message: 'Verification submitted', verification_status: 'pending' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function getMyVerificationStatus(req: AuthRequest, res: Response) {
  try {
    const user = await User.findById(req.user!.id).select('verification_status verification_note nin cac_number verification_docs')
    res.json(user)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}
