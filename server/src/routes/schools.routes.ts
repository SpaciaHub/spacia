import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { authenticate, requireRole, AuthRequest } from '../middleware/auth'
import { School, SchoolInterest } from '../models/School'
import { directory, identify, normalize, publicDirectory } from '../services/schools'

const router = Router()
const admin = [authenticate, requireRole('admin')]
const student = [authenticate, requireRole('student')]
const clean = (value: unknown) => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : ''
const validName = (name: string, min: number, max: number) =>
  name.length >= min && name.length <= max && /[a-z]/i.test(name) && !/[<>@/]/.test(name)

router.get('/', async (_req, res) => {
  const schools = await publicDirectory()
  res.set('Cache-Control', 'public, max-age=0, must-revalidate').json(schools)
})

// Requests also work before signup. No contact details, and nothing public before review.
router.post('/requests', rateLimit({ windowMs: 3600000, limit: 10 }), async (req, res) => {
  const name = clean(req.body?.name)
  const city = clean(req.body?.city)
  if (!validName(name, 4, 130) || !validName(city, 2, 80)) {
    return res.status(400).json({ message: 'Enter the full school name and town or state.' })
  }
  if (identify(await directory(), name)) return res.status(409).json({ message: 'Already listed. Search for the school by name.' })
  const key = normalize(name) + ':' + normalize(city)
  try {
    await School.updateOne({ key }, { $setOnInsert: { key, name, city } }, { upsert: true })
  } catch (e: any) {
    if (e.code !== 11000) throw e
  }
  res.status(202).json({ message: 'Request received.' })
})

router.get('/interest', ...student, async (req: AuthRequest, res) => {
  res.json(await SchoolInterest.distinct('code', { student: req.user!.id }))
})
router.put('/interest/:code', ...student, async (req: AuthRequest, res) => {
  const school = identify(await directory(), String(req.params.code))
  if (!school) return res.status(404).json({ message: 'Unknown school.' })
  const entry = { student: req.user!.id, code: school.code }
  try {
    await SchoolInterest.updateOne(entry, { $setOnInsert: entry }, { upsert: true })
  } catch (e: any) {
    if (e.code !== 11000) throw e
  }
  res.json({ interested: true })
})
router.delete('/interest/:code', ...student, async (req: AuthRequest, res) => {
  await SchoolInterest.deleteOne({ student: req.user!.id, code: String(req.params.code) })
  res.json({ interested: false })
})

router.get('/review', ...admin, async (_req, res) => {
  const pending = await School.find({ status: 'pending' }).sort({ createdAt: 1 }).select('name city')
  const demand = await SchoolInterest.aggregate([
    { $group: { _id: '$code', count: { $sum: 1 } } }, { $sort: { count: -1 } },
  ])
  res.json({ pending, demand })
})

router.patch('/review/:id', ...admin, async (req: AuthRequest, res) => {
  const status = req.body?.status
  if (!['approved', 'dismissed'].includes(status)) return res.status(400).json({ message: 'Choose a review decision.' })
  const fields: Record<string, string> = { status, reviewedBy: req.user!.id }
  if (status === 'approved') {
    const code = clean(req.body.code).toUpperCase()
    const name = clean(req.body.name)
    const city = clean(req.body.city)
    const kind = clean(req.body.kind)
    if (!/^[A-Z][A-Z0-9-]{1,17}$/.test(code) || !validName(name, 4, 130) || !validName(city, 2, 80) ||
      !['University', 'College', 'Polytechnic', 'Other'].includes(kind)) {
      return res.status(400).json({ message: 'Check the name, town, type and unique school code.' })
    }
    const all = await directory()
    if (identify(all, code) || identify(all, name)) return res.status(409).json({ message: 'School name or code already in use.' })
    Object.assign(fields, { code, name, city, kind, key: normalize(name) + ':' + normalize(city) })
  }
  try {
    const updated = await School.findOneAndUpdate({ _id: req.params.id, status: 'pending' },
      { $set: fields }, { new: true })
    if (!updated) return res.status(409).json({ message: 'Request already reviewed.' })
    res.json({ status })
  } catch (e: any) {
    if (e.code !== 11000) throw e
    res.status(409).json({ message: 'That school or code is already registered.' })
  }
})

export default router
