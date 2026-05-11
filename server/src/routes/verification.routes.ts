import { Router } from 'express'
import { submitVerification, getMyVerificationStatus } from '../controllers/verification.controller'
import { authenticate } from '../middleware/auth'

const router = Router()

router.use(authenticate)
router.get('/status', getMyVerificationStatus)
router.post('/submit', submitVerification)

export default router
