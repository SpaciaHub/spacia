import { Request, Response } from 'express'
import User from '../models/User'
import Listing from '../models/Listing'
import Report from '../models/Report'
import Conversation from '../models/Conversation'
import Payment from '../models/Payment'
import Viewing from '../models/Viewing'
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

export async function getLaunchReadiness(req: Request, res: Response) {
  try {
    const staleSince = new Date()
    staleSince.setDate(staleSince.getDate() - 14)

    const [
      totalListings,
      activeListings,
      pendingListings,
      flaggedListings,
      staleListings,
      listingsWithPhotos,
      listingsWithTours,
      listingsWithProof,
      totalListers,
      verifiedListers,
      pendingVerifications,
      openReports,
      seriousOpenReports,
      conversations,
      viewings,
      pendingViewings,
      successfulPayments,
      failedPayments,
      latestListings,
    ] = await Promise.all([
      Listing.countDocuments(),
      Listing.countDocuments({ status: 'active' }),
      Listing.countDocuments({ status: 'pending' }),
      Listing.countDocuments({ status: 'flagged' }),
      Listing.countDocuments({
        status: 'active',
        $or: [
          { availability_confirmed_at: { $exists: false } },
          { availability_confirmed_at: { $lt: staleSince } },
        ],
      }),
      Listing.countDocuments({ 'photos.0': { $exists: true } }),
      Listing.countDocuments({
        $or: [
          { has_360_tour: true },
          { tour_url: { $exists: true, $ne: '' } },
          { 'tour_photos.0': { $exists: true } },
        ],
      }),
      Listing.countDocuments({ proof_verified: true }),
      User.countDocuments({ role: { $in: ['landlord', 'agent'] } }),
      User.countDocuments({ role: { $in: ['landlord', 'agent'] }, verification_status: 'verified' }),
      User.countDocuments({ verification_status: 'pending' }),
      Report.countDocuments({ status: { $in: ['pending', 'reviewing'] } }),
      Report.countDocuments({
        status: { $in: ['pending', 'reviewing'] },
        reason: { $in: ['scam', 'fake_listing', 'already_rented', 'unsafe_agent', 'hidden_fee'] },
      }),
      Conversation.countDocuments(),
      Viewing.countDocuments(),
      Viewing.countDocuments({ status: 'pending' }),
      Payment.countDocuments({ status: 'success' }),
      Payment.countDocuments({ status: 'failed' }),
      Listing.find()
        .select('title status nearest_university nearest_gate availability_confirmed_at proof_verified photos tour_url has_360_tour createdAt')
        .sort({ createdAt: -1 })
        .limit(5),
    ])

    const photoCoverage = totalListings > 0 ? Math.round((listingsWithPhotos / totalListings) * 100) : 0
    const tourCoverage = totalListings > 0 ? Math.round((listingsWithTours / totalListings) * 100) : 0
    const proofCoverage = totalListings > 0 ? Math.round((listingsWithProof / totalListings) * 100) : 0
    const verifiedListerRate = totalListers > 0 ? Math.round((verifiedListers / totalListers) * 100) : 0
    const staleRate = activeListings > 0 ? Math.round((staleListings / activeListings) * 100) : 0

    const checks = [
      {
        key: 'listing_supply',
        label: 'Launch listing supply',
        status: activeListings >= 20 ? 'pass' : activeListings >= 10 ? 'warn' : 'fail',
        value: activeListings,
        target: 20,
        detail: 'Aim for 20+ active listings before pushing students hard.',
      },
      {
        key: 'verified_listers',
        label: 'Verified listers',
        status: verifiedListers >= 5 && verifiedListerRate >= 50 ? 'pass' : verifiedListers >= 2 ? 'warn' : 'fail',
        value: verifiedListers,
        target: 5,
        detail: `${verifiedListerRate}% of landlords/agents are verified.`,
      },
      {
        key: 'ghost_listing_risk',
        label: 'Ghost listing risk',
        status: staleListings === 0 ? 'pass' : staleRate <= 20 ? 'warn' : 'fail',
        value: staleListings,
        target: 0,
        detail: 'Active listings should be confirmed within the last 14 days.',
      },
      {
        key: 'open_reports',
        label: 'Open trust reports',
        status: seriousOpenReports === 0 && openReports <= 2 ? 'pass' : seriousOpenReports <= 1 ? 'warn' : 'fail',
        value: openReports,
        target: 0,
        detail: `${seriousOpenReports} serious report${seriousOpenReports === 1 ? '' : 's'} need attention.`,
      },
      {
        key: 'media_quality',
        label: 'Photo coverage',
        status: photoCoverage >= 90 ? 'pass' : photoCoverage >= 70 ? 'warn' : 'fail',
        value: photoCoverage,
        target: 90,
        suffix: '%',
        detail: 'Listings need photos so students do not bounce.',
      },
      {
        key: 'tour_coverage',
        label: '3D/360 tour coverage',
        status: tourCoverage >= 30 ? 'pass' : tourCoverage >= 10 ? 'warn' : 'fail',
        value: tourCoverage,
        target: 30,
        suffix: '%',
        detail: "This is one of Spacia's strongest differentiators.",
      },
      {
        key: 'payment_path',
        label: 'Payment path',
        status: successfulPayments > 0 ? 'pass' : failedPayments > 0 ? 'warn' : 'fail',
        value: successfulPayments,
        target: 1,
        detail: `${failedPayments} failed payment${failedPayments === 1 ? '' : 's'} recorded.`,
      },
    ]

    const failed = checks.filter((check) => check.status === 'fail').length
    const warnings = checks.filter((check) => check.status === 'warn').length
    const score = Math.max(0, Math.round(((checks.length - failed - warnings * 0.5) / checks.length) * 100))

    res.json({
      score,
      status: failed === 0 && warnings <= 1 ? 'ready' : failed <= 1 ? 'almost_ready' : 'not_ready',
      generated_at: new Date(),
      metrics: {
        total_listings: totalListings,
        active_listings: activeListings,
        pending_listings: pendingListings,
        flagged_listings: flaggedListings,
        stale_listings: staleListings,
        listings_with_photos: listingsWithPhotos,
        listings_with_tours: listingsWithTours,
        proof_verified_listings: listingsWithProof,
        photo_coverage: photoCoverage,
        tour_coverage: tourCoverage,
        proof_coverage: proofCoverage,
        total_listers: totalListers,
        verified_listers: verifiedListers,
        verified_lister_rate: verifiedListerRate,
        pending_verifications: pendingVerifications,
        open_reports: openReports,
        serious_open_reports: seriousOpenReports,
        conversations,
        viewings,
        pending_viewings: pendingViewings,
        successful_payments: successfulPayments,
        failed_payments: failedPayments,
      },
      checks,
      latest_listings: latestListings,
    })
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
