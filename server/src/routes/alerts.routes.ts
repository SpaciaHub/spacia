import { Router } from 'express'
import { randomBytes } from 'crypto'
import { isObjectIdOrHexString } from 'mongoose'
import { authenticate, requireRole, AuthRequest } from '../middleware/auth'
import { SchoolInterest } from '../models/School'
import Listing from '../models/Listing'
import RoomAlert from '../models/RoomAlert'
import User from '../models/User'
import { alertVisibility } from '../services/room-alerts'

const router = Router()
router.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next() })

// Email clients may prefetch GET links. Only a confirmed POST turns off this school's mail.
router.post('/unsubscribe', async (req, res) => {
  const token = req.body?.token
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
    return res.status(400).json({ message: 'Invalid unsubscribe link.' })
  }
  const updated = await SchoolInterest.findOneAndUpdate({ unsubscribeToken: token },
    { frequency: 'off', $unset: { unsubscribeToken: 1, emailSince: 1 } })
  if (updated) await RoomAlert.updateMany({ interest: updated._id }, { $unset: { due: 1 } })
  res.json({ ok: true })
})

router.use(authenticate)

router.get('/demand', requireRole('agent', 'landlord'), async (_req, res) => {
  const counts = await SchoolInterest.aggregate([
    { $lookup: { from: User.collection.name, localField: 'student', foreignField: '_id', as: 'account' } },
    { $match: { 'account.is_active': true, 'account.role': 'student' } },
    { $group: { _id: '$code', students: { $sum: 1 } } },
    { $project: { _id: 0, code: '$_id', students: 1 } },
    { $sort: { students: -1, code: 1 } },
  ])
  res.json(counts)
})

router.use(requireRole('student'))

router.get('/preferences', async (req: AuthRequest, res) => {
  const student = req.user!.id
  const [preferences, account] = await Promise.all([
    SchoolInterest.find({ student }).select('code frequency maxRent roomType -_id').sort({ code: 1 }),
    User.findById(student).select('email_verified'),
  ])
  res.json({ preferences, verified: !!account?.email_verified })
})

router.patch('/preferences/:code', async (req: AuthRequest, res) => {
  const { frequency, roomType, maxRent } = req.body || {}
  if (!['instant', 'weekly', 'off'].includes(frequency) ||
      !['', 'single_room', 'self_contain', 'mini_flat', 'flat', 'shared_room'].includes(roomType) ||
      !Number.isSafeInteger(maxRent) || maxRent < 0) {
    return res.status(400).json({ message: 'Check the email frequency, room type and yearly rent.' })
  }
  const student = req.user!.id
  if (frequency !== 'off' && !await User.exists({ _id: student, email_verified: true })) {
    return res.status(403).json({ message: 'Verify your email before turning on email alerts.' })
  }
  const sub = await SchoolInterest.findOne({ student, code: req.params.code })
  if (!sub) return res.status(404).json({ message: 'Register interest in this school first.' })
  const changed = sub.frequency !== frequency
  const update = frequency === 'off'
    ? { $unset: { unsubscribeToken: 1, emailSince: 1 } }
    : changed ? { emailSince: new Date(), unsubscribeToken: sub.unsubscribeToken || randomBytes(32).toString('hex') } : {}
  const saved = await SchoolInterest.findOneAndUpdate({ _id: sub._id, student, updatedAt: sub.updatedAt },
    { ...update, frequency, maxRent, roomType }, { new: true }).select('code frequency maxRent roomType -_id')
  if (!saved) return res.status(409).json({ message: 'Preferences changed. Refresh and try again.' })
  if (changed) await RoomAlert.updateMany({ interest: sub._id, createdAt: { $lte: saved.updatedAt } }, { $unset: { due: 1 } })
  res.json(saved)
})

router.get('/', async (req: AuthRequest, res) => {
  const student = req.user!.id
  const unread = await RoomAlert.countDocuments({ student, read: false })
  if (req.query.count === 'true') return res.json({ unread })
  const before = req.query.before
  if (before && !isObjectIdOrHexString(before)) return res.status(400).json({ message: 'Invalid page.' })
  const alerts = await RoomAlert.find({ student, ...(before ? { _id: { $lt: before } } : {}) })
    .sort({ _id: -1 }).limit(31).select('listing code createdAt read').lean()
  const more = alerts.length > 30
  const page = alerts.slice(0, 30)
  const listings = page.length ? await Listing.find({ ...await alertVisibility(), _id: { $in: page.map(a => a.listing) } })
    .select('title price_per_year distance_minutes has_360_tour photos nearest_university').lean() : []
  const items = page.map(a => {
    const room = listings.find(l => String(l._id) === String(a.listing) && l.nearest_university === a.code)
    return { id: a._id, code: a.code, createdAt: a.createdAt, read: a.read,
      room: room ? { id: room._id, title: room.title, rent: room.price_per_year, minutes: room.distance_minutes,
        tour: room.has_360_tour, photo: room.photos[0] } : null }
  })
  res.json({ unread, items, more })
})

router.patch('/read/:id', async (req: AuthRequest, res) => {
  const id = req.params.id
  if (id !== 'all' && !isObjectIdOrHexString(id)) return res.status(400).json({ message: 'Invalid alert.' })
  await RoomAlert.updateMany({ student: req.user!.id, read: false, ...(id === 'all' ? {} : { _id: id }) }, { read: true })
  res.json({ ok: true })
})

export default router
