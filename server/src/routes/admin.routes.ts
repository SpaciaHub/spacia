import { Router } from 'express'
import {
  getStats, getVerificationQueue, updateVerification,
  getReports, updateReport, getUsers, toggleUserStatus,
  getAllListings, adminUpdateListing, updateListingProof, getLaunchReadiness, seedPilotData,
} from '../controllers/admin.controller'
import { authenticate, requireRole } from '../middleware/auth'

const router = Router()

router.use(authenticate, requireRole('admin'))

router.get('/stats', getStats)
router.get('/launch-readiness', getLaunchReadiness)
router.post('/seed-pilot', seedPilotData)
router.get('/verifications', getVerificationQueue)
router.patch('/verifications/:id', updateVerification)
router.get('/reports', getReports)
router.patch('/reports/:id', updateReport)
router.get('/users', getUsers)
router.patch('/users/:id/toggle', toggleUserStatus)
router.get('/listings', getAllListings)
router.patch('/listings/:id/proof', updateListingProof)
router.patch('/listings/:id', adminUpdateListing)

export default router
