import { createHash } from 'crypto'
import Listing, { IListing } from '../models/Listing'
import RoomAlert from '../models/RoomAlert'
import { SchoolInterest } from '../models/School'
import User from '../models/User'
import { sendRoomAlert } from './email.service'
import { publicListings } from './publication'

const minute = 60000
const day = 1440 * minute

// Monday 08:00 in Lagos (UTC+1), strictly after publication.
export function nextDigest(date: Date) {
  const next = new Date(date)
  next.setUTCHours(7, 0, 0, 0)
  next.setUTCDate(next.getUTCDate() + (8 - next.getUTCDay()) % 7)
  if (next <= date) next.setUTCDate(next.getUTCDate() + 7)
  return next
}

export async function alertVisibility() {
  return {
    ...await publicListings(), is_demo: { $ne: true }, suspicious: { $ne: true },
    pilot_status: { $ne: 'requested' },
    $nor: [{ availability_confirmed_at: { $lt: new Date(Date.now() - 60 * day) } }],
  }
}

function matches(preference: { code: string; maxRent?: number; roomType?: string }, room: IListing) {
  return room.nearest_university === preference.code &&
    (!preference.maxRent || room.price_per_year <= preference.maxRent) &&
    (!preference.roomType || preference.roomType === room.property_type)
}

export async function collectRoomAlerts() {
  const pending = { alerts_processed: false, published_at: { $exists: true } }
  if (!await Listing.exists(pending)) return
  const rooms = await Listing.find({ ...pending, ...await alertVisibility() }).sort({ published_at: 1 }).limit(40)
  for (const room of rooms) {
    const published = room.published_at!
    const interests = SchoolInterest.find({
      code: room.nearest_university, createdAt: { $lte: published },
    }).cursor()
    for await (const sub of interests) {
      if (!matches(sub, room)) continue
      const due = sub.emailSince && sub.emailSince <= published && sub.frequency !== 'off'
        ? sub.frequency === 'weekly' ? nextDigest(published) : published
        : undefined
      const filter = { student: sub.student, listing: room._id }
      try {
        await RoomAlert.updateOne(filter, { $setOnInsert: {
          ...filter, code: sub.code, interest: sub._id, due, read: false, failures: 0, createdAt: published,
        } }, { upsert: true, timestamps: false })
      } catch (e: any) {
        if (e.code !== 11000) throw e
      }
    }
    // No timestamp change: processing an alert is not a property edit.
    await Listing.updateOne({ _id: room._id, published_at: published },
      { $set: { alerts_processed: true } }, { timestamps: false })
  }
}

export async function deliverRoomAlerts(now = new Date()) {
  const ready = { due: { $lte: now } }
  const candidates = await RoomAlert.aggregate([
    { $match: ready }, { $sort: { due: 1 } }, { $limit: 1000 },
    { $group: { _id: '$interest' } }, { $limit: 50 },
  ])
  if (!candidates.length) return
  const visible = await alertVisibility()
  for (const { _id } of candidates) {
    const lease = new Date(now.getTime() + 5 * minute)
    const sub = await SchoolInterest.findOneAndUpdate({
      _id, $or: [{ mailLease: null }, { mailLease: { $lte: now } }],
    }, { mailLease: lease }, { new: true, timestamps: false })
    if (!sub) {
      if (!await SchoolInterest.exists({ _id })) await RoomAlert.updateMany({ interest: _id, ...ready }, { $unset: { due: 1 } })
      continue
    }
    try {
      const batch = await RoomAlert.find({ interest: _id, ...ready }).sort({ due: 1, _id: 1 })
      if (!batch.length) continue
      const ids = batch.map(item => item._id)
      const clear = { $unset: { due: 1 } }
      const student = await User.findOne({ _id: sub.student, role: 'student', is_active: true, email_verified: true }).select('email')
      if (!student || !sub.unsubscribeToken || !sub.emailSince || sub.frequency === 'off') {
        await RoomAlert.updateMany({ _id: { $in: ids } }, clear)
        continue
      }
      const listings = await Listing.find({ ...visible, _id: { $in: batch.map(a => a.listing) },
        published_at: { $gte: sub.emailSince }, nearest_university: sub.code }).sort({ _id: 1 })
      const rooms = listings.filter(room => matches(sub, room))
      if (!rooms.length) {
        await RoomAlert.updateMany({ _id: { $in: ids } }, clear)
        continue
      }
      if (!await SchoolInterest.exists({ _id, mailLease: lease, unsubscribeToken: sub.unsubscribeToken,
        frequency: sub.frequency, updatedAt: sub.updatedAt })) continue
      const key = 'rooms-' + createHash('sha256').update(ids.map(String).join(':')).digest('hex')
      try {
        await sendRoomAlert(student.email, sub.code, rooms.map(room => ({
          id: String(room._id), title: room.title, rent: room.price_per_year,
          minutes: room.distance_minutes, tour: room.has_360_tour,
        })), sub.unsubscribeToken, key)
      } catch {
        const failures = Math.max(...batch.map(a => a.failures)) + 1
        const retry = new Date(now.getTime() + minute * 2 ** failures)
        await RoomAlert.updateMany({ _id: { $in: ids } }, failures >= 8
          ? { ...clear, $set: { failures } } : { $set: { due: retry, failures } })
        console.warn('[room-alerts] delivery failed', failures)
        continue
      }
      await RoomAlert.updateMany({ _id: { $in: ids } }, { ...clear, $set: { emailed: now } })
    } finally {
      await SchoolInterest.updateOne({ _id, mailLease: lease }, { $unset: { mailLease: 1 } }, { timestamps: false })
    }
  }
}

export function startRoomAlerts() {
  if (process.env.DISABLE_ROOM_ALERTS === 'true') return
  let running = false
  async function tick() {
    if (running) return
    running = true
    try {
      await collectRoomAlerts()
      await deliverRoomAlerts()
    } catch (e) {
      console.error('[room-alerts] worker failed', (e as Error).name)
    } finally {
      running = false
    }
  }
  void tick()
  setInterval(tick, 30000).unref()
}
