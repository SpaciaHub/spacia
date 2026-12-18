import { Router } from 'express'
import { signup, login, getMe, verifyEmail, resendVerification, forgotPassword, resetPassword } from '../controllers/auth.controller'
import { authenticate } from '../middleware/auth'

const router = Router()

router.post('/signup', signup)
router.post('/login', login)
router.get('/verify-email', verifyEmail)
router.post('/resend-verification', authenticate, resendVerification)
router.post('/forgot-password', forgotPassword)
router.post('/reset-password', resetPassword)
router.get('/me', authenticate, getMe)

export default router
