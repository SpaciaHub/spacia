import { Request, Response } from 'express'
import User from '../models/User'
import Listing from '../models/Listing'
import Report from '../models/Report'
import Conversation from '../models/Conversation'
import Payment from '../models/Payment'
import Viewing from '../models/Viewing'
import { AuthRequest } from '../middleware/auth'
import { applyReportConsequences, restoreListingIfClear } from '../utils/reportConsequences'
import { seedPilotListings } from '../utils/pilotSeed'
import { analyzeListingMedia } from '../services/ai-proof.service'
import { emailConfigIssues, notifyAccount } from '../services/email.service'
import { listingCheckoutReady, paymentMode as currentMode } from '../services/paystack'
import mongoose from 'mongoose'
import PilotWaiver, { FIRST_LISTING } from '../models/PilotWaiver'
import { firstPublication, hasPublicationAccess, publicListings, publicationError } from '../services/publication'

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

export async function seedPilotData(req: Request, res: Response) {
  try {
    const result = await seedPilotListings()
    res.json({ message: 'Pilot listings seeded', ...result })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function getLaunchReadiness(req: Request, res: Response) {
  try {
    const staleSince = new Date()
    staleSince.setDate(staleSince.getDate() - 14)
    const paymentConfigured = listingCheckoutReady()
    const paymentMode = currentMode()
    const real = { is_demo: { $ne: true } }
    const visible = { ...await publicListings(), ...real }
    const realIds = await Listing.distinct('_id', real)
    const realActivity = { listing_id: { $in: realIds } }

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
      activeListerIds,
    ] = await Promise.all([
      Listing.countDocuments(real),
      Listing.countDocuments(visible),
      Listing.countDocuments({ ...real, status: 'pending' }),
      Listing.countDocuments({ ...real, status: 'flagged' }),
      Listing.countDocuments({ ...visible, $or: [
        { availability_confirmed_at: { $exists: false } },
        { availability_confirmed_at: { $lt: staleSince } },
      ] }),
      Listing.countDocuments({ ...real, 'photos.4': { $exists: true } }),
      Listing.countDocuments({
        ...real, $or: [{ tour_url: { $type: 'string', $ne: '' } }, { 'tour_photos.0': { $exists: true } }],
      }),
      Listing.countDocuments({ ...real, proof_verified: true }),
      User.countDocuments({ role: { $in: ['landlord', 'agent'] } }),
      User.countDocuments({ role: { $in: ['landlord', 'agent'] }, verification_status: 'verified' }),
      User.countDocuments({ verification_status: 'pending' }),
      Report.countDocuments({ status: { $in: ['pending', 'reviewing'] } }),
      Report.countDocuments({
        status: { $in: ['pending', 'reviewing'] },
        reason: { $in: ['scam', 'fake_listing', 'already_rented', 'unsafe_agent', 'hidden_fee'] },
      }),
      Conversation.countDocuments(realActivity),
      Viewing.countDocuments(realActivity),
      Viewing.countDocuments({ ...realActivity, status: 'pending' }),
      Payment.countDocuments({ ...realActivity, status: 'success', mode: paymentMode, paid_at: { $exists: true } }),
      Payment.countDocuments({ ...realActivity, status: 'failed', mode: paymentMode }),
      Listing.find(real)
        .select('title status nearest_university nearest_gate availability_confirmed_at proof_verified photos tour_url has_360_tour createdAt')
        .sort({ createdAt: -1 })
        .limit(5),
      Listing.distinct('landlord_id', visible),
    ])

    const photoCoverage = totalListings > 0 ? Math.round((listingsWithPhotos / totalListings) * 100) : 0
    const tourCoverage = totalListings > 0 ? Math.round((listingsWithTours / totalListings) * 100) : 0
    const proofCoverage = totalListings > 0 ? Math.round((listingsWithProof / totalListings) * 100) : 0
    const verifiedListerRate = totalListers > 0 ? Math.round((verifiedListers / totalListers) * 100) : 0
    const staleRate = activeListings > 0 ? Math.round((staleListings / activeListings) * 100) : 0
    const activeListers = activeListerIds.length

    const freePilot = !await PilotWaiver.exists({})
    const settings = ['CLIENT_URL', 'RESEND_API_KEY', 'EMAIL_FROM', ...(!freePilot ? ['YOUVERIFY_API_KEY'] : []), 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']
    const emailIssues = emailConfigIssues()
    const missing = settings.filter(k => !process.env[k]?.trim() || emailIssues.includes(k))
    const checks = [
      {
        key: 'listing_supply',
        label: 'Pilot listing supply',
        status: activeListings >= 3 ? 'pass' : activeListings >= 1 ? 'warn' : 'fail',
        value: activeListings,
        target: 3,
        detail: 'A controlled launch can start with 3+ active listings for one school. Aim for 20+ before a public push.',
      },
      {
        key: 'lister_accountability',
        label: 'Lister accountability',
        status: activeListers >= 3 && openReports === 0 ? 'pass' : activeListers >= 1 ? 'warn' : 'fail',
        value: activeListers,
        target: 3,
        detail: `${verifiedListers} formally verified lister${verifiedListers === 1 ? '' : 's'}; ${verifiedListerRate}% KYC rate. Push KYC before wider launch.`,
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
        key: 'pilot_waiver',
        label: 'First agent fee waiver',
        value: freePilot ? 1 : 0, target: 1, status: 'pass',
        detail: freePilot ? 'Available. Confirm ID and property authorisation in person or review automated verification first.' : 'Used. Further listings require payment.',
      },
      {
        key: 'payment_path',
        label: 'Listing fee checkout',
        status: !paymentConfigured ? (freePilot ? 'warn' : 'fail') : paymentMode === 'live' && successfulPayments > 0 ? 'pass' : 'warn',
        value: successfulPayments,
        target: 1,
        detail: paymentConfigured
          ? `${paymentMode} mode: ${successfulPayments} verified listing payments. Student deposits are disabled.`
          : 'Check the payment key and callback origin. Student deposits are disabled.',
      },
      {
        key: 'onboarding_services',
        label: 'Agent onboarding configuration',
        value: settings.length - missing.length, target: settings.length,
        status: missing.length ? 'fail' : 'pass',
        detail: missing.length ? 'Missing or invalid: ' + missing.join(', ') : 'Settings present. Test delivery, identity checks and photo uploads before launch.',
      },
    ]

    const failed = checks.filter((check) => check.status === 'fail').length
    const warnings = checks.filter((check) => check.status === 'warn').length
    const score = Math.max(0, Math.round(((checks.length - failed - warnings * 0.5) / checks.length) * 100))

    res.json({
      score,
      status: failed === 0 && warnings <= 1 && paymentMode === 'live' && successfulPayments > 0 ? 'ready' : failed <= 1 ? 'almost_ready' : 'not_ready',
      generated_at: new Date(),
      launch_mode: 'controlled_pilot',
      public_launch_target: {
        active_listings: 20,
        verified_listers: 5,
        tour_coverage: 30,
        payment_tested: true,
      },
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
        active_listers: activeListers,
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
        payment_configured: paymentConfigured,
        payment_mode: paymentMode,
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
      .select('full_name email phone role nin cac_number verification_docs verification_method verification_consent_at verification_status createdAt')
      .sort({ createdAt: 1 })
      .lean()
    res.json(applicants.map(a => ({ ...a, nin: a.nin ? '*******' + a.nin.slice(-4) : undefined })))
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function updateVerification(req: AuthRequest, res: Response) {
  const { status } = req.body
  if (!['verified', 'suspended'].includes(status)) return res.status(400).json({ message: 'Invalid decision.' })
  const manual = req.body.method === 'in_person'
  const approved = status === 'verified'
  if (manual && typeof req.body.submitted_at !== 'string') return res.status(400).json({ message: 'Reload this application.' })
  if (manual && approved) {
    if (req.body.id_checked !== true || req.body.authority_checked !== true) {
      return res.status(400).json({ message: 'Confirm the original ID and property authorisation in person.' })
    }
    if (await PilotWaiver.exists({})) return res.status(409).json({ message: 'The in-person pilot has closed.' })
  }
  const user = await User.findOneAndUpdate({
    _id: req.params.id, verification_status: 'pending', is_active: true,
    role: manual ? 'agent' : { $in: ['landlord', 'agent'] },
    verification_method: manual ? 'in_person' : { $ne: 'in_person' },
    ...(manual ? { verification_consent_at: req.body.submitted_at } : {}),
    ...(approved ? { email_verified: true, ...(!manual && {
      verification_method: 'automated', verification_consent_at: { $exists: true }, 'verification_docs.0': { $exists: true },
    }) } : {}),
  }, {
    verification_id_checked: manual && approved, verification_authority_checked: manual && approved,
    verification_status: status, verification_reviewed_at: new Date(), verification_reviewed_by: req.user!.id,
  }, { new: true }).select('verification_status')
  if (!user) return res.status(409).json({ message: 'Already reviewed or requires a new private submission.' })
  void notifyAccount(user._id, 'Spacia verification update',
    status === 'verified' ? 'Your account is verified. You can now publish rooms.' : 'Please resubmit your verification documents.',
    '/dashboard/verify')
  res.json(user)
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
      .select('full_name email phone role university verification_status is_active createdAt business_name')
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

export async function decidePilot(req: AuthRequest, res: Response) {
  const { decision, updatedAt } = req.body
  if (!['approved', 'declined'].includes(decision) || typeof updatedAt !== 'string') {
    return res.status(400).json({ message: 'Review a current request first.' })
  }
  try {
    const result = await mongoose.connection.transaction(async session => {
      const listing = await Listing.findOne({
        _id: req.params.id, updatedAt, status: 'pending', pilot_status: 'requested', is_demo: { $ne: true },
      }).session(session)
      if (!listing) return { error: 'Request changed. Refresh and review it again.' }
      if (decision === 'approved') {
        const issue = await publicationError(listing, session)
        if (issue) return { error: issue }
        if (listing.suspicious || await Payment.exists({ listing_id: listing._id }).session(session)) {
          return { error: 'Resolve flags or payments before approval.' }
        }
        await new PilotWaiver({
          _id: FIRST_LISTING, listing_id: listing._id, landlord_id: listing.landlord_id, approved_by: req.user!.id,
        }).save({ session })
        listing.set(firstPublication(listing))
        listing.status = 'active'
      }
      listing.pilot_status = decision
      await listing.save({ session })
      return { listing }
    })
    if (!result.listing) return res.status(409).json({ message: result.error })
    void notifyAccount(result.listing.landlord_id, 'Pilot listing decision', decision === 'approved'
      ? 'Your room is live. The listing fee was waived.'
      : 'Your pilot request was declined. No charge was made.', '/dashboard/listings')
    res.json({ status: result.listing.status, pilot_status: decision })
  } catch (err: any) {
    if (err.code === 11000) return res.status(409).json({ message: 'The pilot waiver was already used.' })
    throw err
  }
}

export async function adminUpdateListing(req: AuthRequest, res: Response) {
  try {
    const { status } = req.body
    if (!['pending', 'flagged', 'expired', 'active', 'rented'].includes(status)) {
      return res.status(400).json({ message: 'Invalid listing status' })
    }
    const current = await Listing.findById(req.params.id)
    if (!current) return res.status(404).json({ message: 'Listing not found' })
    if (status === 'active') {
      if (!current.is_demo && current.status !== 'active' && !await hasPublicationAccess(current._id)) {
        return res.status(409).json({ message: 'Approve a pilot waiver or collect the listing fee first.' })
      }
      const issue = await publicationError(current)
      if (issue) return res.status(400).json({ message: issue })
    }
    const listing = await Listing.findOneAndUpdate({ _id: current._id, updatedAt: current.updatedAt },
      { status, ...(status === 'active' ? firstPublication(current) : {}) }, { new: true })
    if (!listing) return res.status(404).json({ message: 'Listing not found' })
    res.json(listing)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function updateListingProof(req: AuthRequest, res: Response) {
  try {
    const { proof_verified, visited_by_spacia, is_demo, suspicious } = req.body
    const update: any = {}
    if (typeof proof_verified === 'boolean') update.proof_verified = proof_verified
    if (typeof visited_by_spacia === 'boolean') update.visited_by_spacia = visited_by_spacia
    if (is_demo === false && await Listing.exists({ _id: req.params.id, is_demo: true }) && !await hasPublicationAccess(req.params.id)) {
      return res.status(409).json({ message: 'Demo listings cannot be converted into unpaid live rooms.' })
    }
    if (typeof is_demo === 'boolean') update.is_demo = is_demo
    if (typeof suspicious === 'boolean') update.suspicious = suspicious

    const listing = await Listing.findByIdAndUpdate(
      req.params.id,
      update,
      { new: true }
    ).populate('landlord_id', 'full_name email verification_status')
    if (!listing) return res.status(404).json({ message: 'Listing not found' })
    res.json(listing)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function analyzeListingProof(req: AuthRequest, res: Response) {
  try {
    const result = await analyzeListingMedia(String(req.params.id))
    if (!result) return res.status(404).json({ message: 'Listing not found or changed during scan' })
    const { listing, scanError } = result

    await listing.populate('landlord_id', 'full_name email verification_status')
    res.json(scanError ? { ...listing.toObject(), scan_error: scanError } : listing)
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'AI proof analysis failed' })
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
