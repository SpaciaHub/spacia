import { Request, Response } from 'express'
import Listing from '../models/Listing'
import { publicListings } from '../services/publication'
import User from '../models/User'
import { attachListerTrust, buildListerTrustSummaries } from '../utils/listerTrust'
import { buildVerificationLevels } from '../utils/verificationLevels'

export async function getListerProfile(req: Request, res: Response) {
  try {
    const lister = await User.findOne({
      _id: req.params.id,
      role: { $in: ['landlord', 'agent'] },
      is_active: true,
    }).select('full_name business_name avatar_url role verification_status universities phone nin verification_docs verification_method verification_id_checked verification_authority_checked createdAt')

    if (!lister) return res.status(404).json({ message: 'Lister not found' })

    const [trustMap, listings] = await Promise.all([
      buildListerTrustSummaries([lister._id as any]),
      Listing.find(await publicListings(lister._id))
        .populate('landlord_id', 'full_name verification_status avatar_url')
        .sort({ availability_confirmed_at: -1, createdAt: -1 }),
    ])

    const trustedListings = await attachListerTrust(listings)
    const trust_summary = trustMap.get(String(lister._id))
    const plainLister: any = lister.toObject()
    const verification_levels = buildVerificationLevels(plainLister, trust_summary)
    delete plainLister.phone
    delete plainLister.nin
    delete plainLister.verification_docs
    delete plainLister.verification_method
    delete plainLister.verification_id_checked
    delete plainLister.verification_authority_checked

    res.json({
      lister: {
        ...plainLister,
        trust_summary,
        verification_levels,
      },
      listings: trustedListings,
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Server error' })
  }
}
