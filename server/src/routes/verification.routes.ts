import { Router } from 'express'
import multer from 'multer'
import { requestInPerson, getDocument, submitVerification, getMyVerificationStatus } from '../controllers/verification.controller'
import { authenticate, requireRole } from '../middleware/auth'

const router = Router()

router.use(authenticate)
router.get('/status', getMyVerificationStatus)
const documents = multer({
  storage: multer.memoryStorage(),
  limits: { files: 3, fileSize: 5 * 1024 * 1024, fields: 5, fieldSize: 5 * 1024 * 1024, parts: 9 },
}).array('documents', 3)

router.get('/documents/:id', getDocument)
router.post('/in-person', requireRole('agent'), requestInPerson)
router.post('/submit', requireRole('landlord', 'agent'), (req, res, next) => {
  documents(req, res, err => {
    if (err) return res.status(400).json({ message: 'Use up to three JPG or PNG files, 5 MB each.' })
    next()
  })
}, submitVerification)

export default router
