import { Router } from 'express'
import multer from 'multer'
import rateLimit from 'express-rate-limit'
import Conversation from '../models/Conversation'
import {
  getConversations, getConversation,
  startConversation, sendMessage, markRead, getPhoto, reportPhoto,
} from '../controllers/messages.controller'
import { authenticate, type AuthRequest } from '../middleware/auth'

const router = Router()

router.get('/', authenticate, getConversations)
router.get('/:id', authenticate, getConversation)
router.post('/', authenticate, startConversation)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { files: 5, fileSize: 3 * 1024 * 1024, fields: 3, fieldSize: 8192, parts: 9 },
}).array('photos', 5)
const mediaLimit = rateLimit({
  windowMs: 60_000, limit: 8,
  keyGenerator: (req: AuthRequest) => req.user!.id,
  skip: req => !req.is('multipart/form-data'),
  message: { message: 'Please wait a minute before sending more photos.' },
})
router.post('/:id/messages', authenticate, mediaLimit, async (req: AuthRequest, res, next) => {
  if (!req.is('multipart/form-data')) return next()
  if (!await Conversation.exists({ _id: req.params.id, $or: [{ student_id: req.user!.id }, { landlord_id: req.user!.id }] })) {
    return res.status(404).json({ message: 'Conversation not found' })
  }
  upload(req, res, error => {
    if (error) return res.status(400).json({ message: 'Choose up to five photos, each under 3 MB after compression.' })
    next()
  })
}, sendMessage)
router.get('/:id/photos/:photo', authenticate, getPhoto)
router.post('/:id/photos/:photo/report', authenticate, reportPhoto)

router.patch('/:id/read', authenticate, markRead)

export default router
