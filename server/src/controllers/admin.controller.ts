import { Request, Response } from 'express'
import User from '../models/User'
import Listing from '../models/Listing'
import Report from '../models/Report'
import { AuthRequest } from '../middleware/auth'
import { applyReportConsequences, restoreListingIfClear } from '../utils/reportConsequences'

export async function getStats(req: Request, res: Response) {
  try {
    const [users, listings, pending_verifications, open_reports] = await Promise.all([
      User.countDocuments(),
      Listing.countDocuments({ status: 'active' }),
      User.countDocuments({ verification_status: 'pending' }),
      Report.countDocuments({ status: 'pending' }),
    ])
    res.json({ users, listings, pending_verifications, open_reports })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function getVerificationQueue(req: Request, res: Response) {
  try {
    const applicants = await User.find({ verification_status: 'pending' })
      .select('-password')
      .sort({ createdAt: 1 })
    res.json(applicants)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function updateVerification(req: AuthRequest, res: Response) {
  try {
    const { status } = req.body
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { verification_status: status },
      { new: true }
    ).select('-password')
    if (!user) return res.status(404).json({ message: 'User not found' })
    res.json(user)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function getReports(req: Request, res: Response) {
  try {
    const reports = await Report.find()
      .populate('reporter_id', 'full_name email')
      .populate('reported_user_id', 'full_name email')
      .populate('reported_listing_id', 'title status')
      .sort({ createdAt: -1 })
    res.json(reports)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function updateReport(req: AuthRequest, res: Response) {
  try {
    const { status, notes } = req.body
    const existing = await Report.findById(req.params.id)
    if (!existing) return res.status(404).json({ message: 'Report not found' })

    let action_taken = ''
    if (status === 'resolved') {
      action_taken = await applyReportConsequences(existing.reported_listing_id, existing.reason, true)
    } else if (status === 'dismissed') {
      action_taken = await restoreListingIfClear(existing.reported_listing_id)
    }

    const report = await Report.findByIdAndUpdate(
      req.params.id,
      { status, notes, action_taken, reviewed_by: req.user!.id },
      { new: true }
    )
    if (!report) return res.status(404).json({ message: 'Report not found' })
    res.json(report)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function getUsers(req: Request, res: Response) {
  try {
    const { role, verification_status, page = 1, limit = 20 } = req.query
    const filter: any = {}
    if (role) filter.role = role
    if (verification_status) filter.verification_status = verification_status

    const users = await User.find(filter)
      .select('-password')
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .sort({ createdAt: -1 })

    const total = await User.countDocuments(filter)
    res.json({ users, total })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function getAllListings(req: Request, res: Response) {
  try {
    const { status, page = 1, limit = 50 } = req.query
    const filter: any = {}
    if (status) filter.status = status

    const listings = await Listing.find(filter)
      .populate('landlord_id', 'full_name email verification_status')
      .sort({ createdAt: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))

    const total = await Listing.countDocuments(filter)
    res.json({ listings, total })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function adminUpdateListing(req: AuthRequest, res: Response) {
  try {
    const listing = await Listing.findByIdAndUpdate(req.params.id, req.body, { new: true })
    if (!listing) return res.status(404).json({ message: 'Listing not found' })
    res.json(listing)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function updateListingProof(req: AuthRequest, res: Response) {
  try {
    const { proof_verified } = req.body
    const listing = await Listing.findByIdAndUpdate(
      req.params.id,
      { proof_verified: Boolean(proof_verified) },
      { new: true }
    ).populate('landlord_id', 'full_name email verification_status')
    if (!listing) return res.status(404).json({ message: 'Listing not found' })
    res.json(listing)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function toggleUserStatus(req: AuthRequest, res: Response) {
  try {
    const user = await User.findById(req.params.id)
    if (!user) return res.status(404).json({ message: 'User not found' })
    user.is_active = !user.is_active
    await user.save()
    res.json({ is_active: user.is_active })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}
