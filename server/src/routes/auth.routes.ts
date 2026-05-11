import { Router } from 'express'
import { signup, login, getMe, verifyEmail } from '../controllers/auth.controller'
import { authenticate } from '../middleware/auth'

const router = Router()

router.post('/signup', signup)
router.post('/login', login)
router.get('/verify-email', verifyEmail)
router.get('/me', authenticate, getMe)

export default router
