import { Response } from 'express'
import User from '../models/User'
import { AuthRequest } from '../middleware/auth'
import { buildVerificationLevels } from '../utils/verificationLevels'

async function verifyNINWithFace(nin: string, selfieBase64: string): Promise<{ valid: boolean; faceMatch: boolean; name?: string; reason?: string }> {
  try {
    const res = await fetch('https://api.youverify.co/v2/api/identity/ng/nin/photo', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'token': process.env.YOUVERIFY_API_KEY!,
      },
      body: JSON.stringify({
        id: nin,
        isSubjectConsent: true,
        faceData: selfieBase64,
      }),
    })

    const data = await res.json() as {
      success: boolean
      message?: string
      data?: {
        firstName?: string
        lastName?: string
        middleName?: string
        faceData?: { match?: boolean; confidence?: number }
      }
    }

    if (!data.success) {
      return { valid: false, faceMatch: false, reason: data.message || 'NIN verification failed' }
    }

    const faceMatch = data.data?.faceData?.match ?? false
    const name = [data.data?.firstName, data.data?.middleName, data.data?.lastName]
      .filter(Boolean).join(' ')

    return { valid: true, faceMatch, name }
  } catch {
    return { valid: false, faceMatch: false, reason: 'Verification service unavailable' }
  }
}

export async function submitVerification(req: AuthRequest, res: Response) {
  try {
    const { nin, cac_number, verification_docs, selfie } = req.body

    const user = await User.findById(req.user!.id)
    if (!user) return res.status(404).json({ message: 'User not found' })

    if (user.verification_status === 'verified') {
      return res.status(400).json({ message: 'Already verified' })
    }

    if (!nin) return res.status(400).json({ message: 'NIN is required' })
    if (!selfie) return res.status(400).json({ message: 'Selfie is required for facial verification' })

    const result = await verifyNINWithFace(nin, selfie)

    if (!result.valid) {
      return res.status(400).json({ message: result.reason || 'NIN could not be verified. Please check the number and try again.' })
    }

    if (!result.faceMatch) {
      return res.status(400).json({ message: 'Face does not match NIN record. Please take a clearer selfie and try again.' })
    }

    user.nin = nin
    user.cac_number = cac_number
    user.verification_docs = verification_docs
    user.verification_status = 'pending'
    await user.save()

    res.json({
      message: 'Verification submitted',
      verification_status: 'pending',
      nin_verified: true,
      nin_name: result.name,
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function getMyVerificationStatus(req: AuthRequest, res: Response) {
  try {
    const user = await User.findById(req.user!.id).select('verification_status verification_note phone nin cac_number verification_docs')
    if (!user) return res.status(404).json({ message: 'User not found' })
    res.json({
      ...user.toObject(),
      verification_levels: buildVerificationLevels(user),
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}
