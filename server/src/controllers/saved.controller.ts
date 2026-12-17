import { Response } from 'express'
import User from '../models/User'
import Listing from '../models/Listing'
import { publicListings } from '../services/publication'
import { AuthRequest } from '../middleware/auth'

export async function getSaved(req: AuthRequest, res: Response) {
  try {
    if (req.user!.role !== 'student') {
      return res.status(403).json({ message: 'Only students can save listings' })
    }

    const user = await User.findById(req.user!.id).select('saved_listings')
    if (!user) return res.status(404).json({ message: 'User not found' })

    const listings = await Listing.find({
      _id: { $in: user.saved_listings || [] },
      ...await publicListings(),
    }).populate('landlord_id', 'full_name verification_status')

    res.json({ listings, total: listings.length })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function toggleSaved(req: AuthRequest, res: Response) {
  try {
    if (req.user!.role !== 'student') {
      return res.status(403).json({ message: 'Only students can save listings' })
    }

    const userId = req.user!.id
    const listingId = req.params.id

    const user = await User.findById(userId).select('saved_listings')
    if (!user) return res.status(404).json({ message: 'User not found' })

    const saved = user.saved_listings || []
    const isSaved = saved.some((id: any) => id.toString() === listingId)

    await User.findByIdAndUpdate(userId, isSaved
      ? { $pull: { saved_listings: listingId } }
      : { $addToSet: { saved_listings: listingId } }
    )

    res.json({ saved: !isSaved })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function getSavedIds(req: AuthRequest, res: Response) {
  try {
    if (req.user!.role !== 'student') {
      return res.json({ ids: [] })
    }

    const user = await User.findById(req.user!.id).select('saved_listings')
    res.json({ ids: (user?.saved_listings || []).map((id: any) => id.toString()) })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}
