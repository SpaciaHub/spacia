import Listing from '../models/Listing'
import User from '../models/User'
import { sendListingReconfirmEmail } from './email.service'

const DAY_MS = 24 * 60 * 60 * 1000
const REMIND_AFTER_DAYS = 25 // a few days before the 30-day stale mark
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000 // every 6 hours

// Finds active listings that haven't been re-confirmed in a while and nudges the
// lister to confirm availability. Reminds once per confirmation cycle: once the
// lister re-confirms (availability_confirmed_at advances), they become eligible again later.
export async function runListingReminderSweep() {
  const cutoff = new Date(Date.now() - REMIND_AFTER_DAYS * DAY_MS)

  const listings = await Listing.find({
    status: 'active',
    availability_confirmed_at: { $lt: cutoff },
    $or: [
      { reconfirm_reminder_sent_at: { $exists: false } },
      { $expr: { $lt: ['$reconfirm_reminder_sent_at', '$availability_confirmed_at'] } },
    ],
  })
    .populate('landlord_id', 'full_name email')
    .limit(50)

  for (const listing of listings) {
    const landlord: any = listing.landlord_id
    if (!landlord?.email) continue
    try {
      const confirmedAt = listing.availability_confirmed_at ? new Date(listing.availability_confirmed_at).getTime() : Date.now()
      const daysSince = Math.max(1, Math.round((Date.now() - confirmedAt) / DAY_MS))
      await sendListingReconfirmEmail(landlord.email, landlord.full_name ?? 'there', {
        listingTitle: listing.title,
        daysSince,
      })
      await Listing.updateOne({ _id: listing._id }, { reconfirm_reminder_sent_at: new Date() })
    } catch (error) {
      console.error('Failed to send listing reconfirm reminder', error)
    }
  }
}

export function startListingReminderWorker() {
  if (process.env.DISABLE_LISTING_REMINDERS === 'true') return

  setTimeout(() => {
    runListingReminderSweep().catch((error) => console.error('Listing reminder sweep failed', error))
  }, 60 * 1000)

  setInterval(() => {
    runListingReminderSweep().catch((error) => console.error('Listing reminder sweep failed', error))
  }, CHECK_INTERVAL_MS)
}
