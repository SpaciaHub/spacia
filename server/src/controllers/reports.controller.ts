import { Response } from 'express'
import Report from '../models/Report'
import Listing from '../models/Listing'
import { AuthRequest } from '../middleware/auth'

export async function createReport(req: AuthRequest, res: Response) {
  try {
    const { reported_listing_id, reported_user_id, reason, details } = req.body
    let resolvedReportedUserId = reported_user_id

    if (!resolvedReportedUserId && reported_listing_id) {
      const listing = await Listing.findById(reported_listing_id).select('landlord_id')
      resolvedReportedUserId = listing?.landlord_id
    }

    const report = await Report.create({
      reporter_id: req.user!.id,
      reported_listing_id,
      reported_user_id: resolvedReportedUserId,
      reason,
      notes: details,
    })
    res.status(201).json(report)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}
