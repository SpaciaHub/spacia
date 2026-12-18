import { Response } from 'express'
import mongoose from 'mongoose'
import PilotWaiver from '../models/PilotWaiver'
import VerificationFile from '../models/VerificationFile'
import User from '../models/User'
import { AuthRequest } from '../middleware/auth'
import { buildVerificationLevels } from '../utils/verificationLevels'

async function verifyNINWithFace(nin: string, selfieBase64: string): Promise<{ valid: boolean; faceMatch: boolean; name?: string; reason?: string }> {
  try {
    const res = await fetch('https://api.youverify.co/v2/api/identity/ng/nin/photo', {
      method: 'POST', signal: AbortSignal.timeout(15000),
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

    if (!res.ok || data.success !== true) {
      return { valid: false, faceMatch: false, reason: 'NIN check unavailable or unsuccessful. Check your details or contact Spacia.' }
    }

    const faceMatch = data.data?.faceData?.match === true
    const name = [data.data?.firstName, data.data?.middleName, data.data?.lastName]
      .filter(Boolean).join(' ')

    return { valid: true, faceMatch, name }
  } catch {
    return { valid: false, faceMatch: false, reason: 'Verification service unavailable' }
  }
}

export async function requestInPerson(req: AuthRequest, res: Response) {
  if (req.body?.consent !== true) return res.status(400).json({ message: 'Consent is required.' })
  if (await PilotWaiver.exists({})) return res.status(409).json({ message: 'The in-person pilot has closed.' })
  const updated = await mongoose.connection.transaction(async session => {
    const user = await User.findOneAndUpdate({
      _id: req.user!.id, email_verified: true, role: 'agent', is_active: true,
      verification_status: { $in: ['unverified', 'suspended'] },
    }, {
      verification_method: 'in_person', verification_consent_at: new Date(), verification_status: 'pending',
      verification_docs: [], verification_id_checked: false, verification_authority_checked: false,
      $unset: { nin: 1, verification_reviewed_at: 1, verification_reviewed_by: 1, verification_note: 1 },
    }, { session })
    if (!user) return false
    await VerificationFile.deleteMany({ applicant: user._id }, { session })
    return true
  })
  if (!updated) return res.status(409).json({ message: 'Check your email verification and application status.' })
  res.json({ verification_status: 'pending', verification_method: 'in_person' })
}

export async function submitVerification(req: AuthRequest, res: Response) {
  try {
    const { nin, cac_number, selfie, consent } = req.body || {}
    if (consent !== 'yes') return res.status(400).json({ message: 'Consent is required for identity verification.' })
    if (typeof nin !== 'string' || !/^\d{11}$/.test(nin) || typeof selfie !== 'string' || !selfie) {
      return res.status(400).json({ message: 'Enter your 11-digit NIN and take a selfie.' })
    }
    const files = (req.files ?? []) as Express.Multer.File[]
    if (!files.length || files.some(file => !documentType(file.buffer))) {
      return res.status(400).json({ message: 'Include proof of ownership or authorisation as a JPG or PNG.' })
    }
    if (!process.env.YOUVERIFY_API_KEY) return res.status(503).json({ message: 'Verification is temporarily unavailable.' })
    const eligible = { _id: req.user!.id, verification_status: { $in: ['unverified', 'suspended'] } }
    const applicant = await User.findOne(eligible).select('email_verified')
    if (!applicant) return res.status(409).json({ message: 'Already submitted.' })
    if (!applicant.email_verified) return res.status(403).json({ message: 'Verify your email first.' })

    const result = await verifyNINWithFace(nin, selfie)

    if (!result.valid) {
      return res.status(400).json({ message: result.reason || 'NIN could not be verified. Please check the number and try again.' })
    }

    if (!result.faceMatch) {
      return res.status(400).json({ message: 'Face does not match NIN record. Please take a clearer selfie and try again.' })
    }

    const saved = await mongoose.connection.transaction(async session => {
      const docs = files.map(file => new VerificationFile({
        applicant: req.user!.id, mime: documentType(file.buffer), bytes: file.buffer,
      }))
      const user = await User.findOneAndUpdate(eligible, {
        verification_method: 'automated', verification_id_checked: false, verification_authority_checked: false,
        nin: '*******' + nin.slice(-4), cac_number,
        verification_docs: docs.map(doc => doc.id), verification_status: 'pending',
        verification_consent_at: new Date(),
      }, { session })
      if (!user) return false
      await VerificationFile.deleteMany({ applicant: user._id }, { session })
      await VerificationFile.insertMany(docs, { session })
      return true
    })
    if (!saved) return res.status(409).json({ message: 'Already submitted.' })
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
    const user = await User.findById(req.user!.id).select('verification_method verification_id_checked verification_authority_checked email_verified verification_status verification_note phone nin cac_number verification_docs')
    if (!user) return res.status(404).json({ message: 'User not found' })
    res.json({
      ...user.toObject(), nin: undefined, verification_docs: undefined,
      automated_available: Boolean(process.env.YOUVERIFY_API_KEY?.trim()),
      pilot_available: req.user!.role === 'agent' && !(await PilotWaiver.exists({})),
      verification_levels: buildVerificationLevels(user),
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

function documentType(bytes: Buffer) {
  if (bytes.subarray(0, 3).toString('hex') === 'ffd8ff') return 'image/jpeg'
  if (bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'image/png'
  return null
}

export async function getDocument(req: AuthRequest, res: Response) {
  const id = req.params.id
  if (!mongoose.isObjectIdOrHexString(id)) return res.sendStatus(404)
  const file = await VerificationFile.findOne({
    _id: id, ...(req.user!.role === 'admin' ? {} : { applicant: req.user!.id }),
  }).select('+bytes')
  if (!file) return res.sendStatus(404)
  res.set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' })
  res.type(file.mime).send(Buffer.from(file.bytes))
}
