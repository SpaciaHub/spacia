import { Router } from 'express'
import {
  getStats, getVerificationQueue, updateVerification,
  getReports, updateReport, getUsers, toggleUserStatus,
} from '../controllers/admin.controller'
import { authenticate, requireRole } from '../middleware/auth'

const router = Router()

router.use(authenticate, requireRole('admin'))

router.get('/stats', getStats)
router.get('/verifications', getVerificationQueue)
router.patch('/verifications/:id', updateVerification)
router.get('/reports', getReports)
router.patch('/reports/:id', updateReport)
router.get('/users', getUsers)
router.patch('/users/:id/toggle', toggleUserStatus)

export default router
