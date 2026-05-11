import { Response } from 'express'
import Report from '../models/Report'
import { AuthRequest } from '../middleware/auth'

export async function createReport(req: AuthRequest, res: Response) {
  try {
    const { reported_listing_id, reported_user_id, reason, details } = req.body
    const report = await Report.create({
      reporter_id: req.user!.id,
      reported_listing_id,
      reported_user_id,
      reason,
      notes: details,
    })
    res.status(201).json(report)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}
