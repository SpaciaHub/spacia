import { Response } from 'express'
import Report from '../models/Report'
import Listing from '../models/Listing'
import { AuthRequest } from '../middleware/auth'
import { applyReportConsequences } from '../utils/reportConsequences'

export async function createReport(req: AuthRequest, res: Response) {
  try {
    const { reported_listing_id, reported_user_id, reason, details } = req.body
    let resolvedReportedUserId = reported_user_id

    if (reported_listing_id) {
      const duplicate = await Report.exists({
        reporter_id: req.user!.id,
        reported_listing_id,
        status: { $in: ['pending', 'reviewing'] },
      })
      if (duplicate) return res.status(400).json({ message: 'You already have an open report on this listing' })
    }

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

    const action_taken = await applyReportConsequences(reported_listing_id, reason)
    if (action_taken) {
      report.action_taken = action_taken
      await report.save()
    }

    res.status(201).json(report)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}
