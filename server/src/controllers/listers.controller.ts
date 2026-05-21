import { Request, Response } from 'express'
import Listing from '../models/Listing'
import User from '../models/User'
import { attachListerTrust, buildListerTrustSummaries } from '../utils/listerTrust'

export async function getListerProfile(req: Request, res: Response) {
  try {
    const lister = await User.findOne({
      _id: req.params.id,
      role: { $in: ['landlord', 'agent'] },
      is_active: true,
    }).select('full_name business_name avatar_url role verification_status universities createdAt')

    if (!lister) return res.status(404).json({ message: 'Lister not found' })

    const [trustMap, listings] = await Promise.all([
      buildListerTrustSummaries([lister._id as any]),
      Listing.find({ landlord_id: lister._id, status: 'active' })
        .populate('landlord_id', 'full_name verification_status avatar_url')
        .sort({ availability_confirmed_at: -1, createdAt: -1 }),
    ])

    const trustedListings = await attachListerTrust(listings)
    const trust_summary = trustMap.get(String(lister._id))

    res.json({
      lister: {
        ...lister.toObject(),
        trust_summary,
      },
      listings: trustedListings,
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Server error' })
  }
}
