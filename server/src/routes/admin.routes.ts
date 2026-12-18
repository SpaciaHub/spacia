import { Router } from 'express'
import {
  decidePilot, getStats, getVerificationQueue, updateVerification,
  getReports, updateReport, getUsers, toggleUserStatus,
  getAllListings, adminUpdateListing, updateListingProof, analyzeListingProof, getLaunchReadiness, seedPilotData,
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
router.patch('/listings/:id/pilot', decidePilot)
router.patch('/listings/:id/proof', updateListingProof)
router.post('/listings/:id/analyze-proof', analyzeListingProof)
router.patch('/listings/:id', adminUpdateListing)

export default router
