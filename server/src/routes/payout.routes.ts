import { Router } from 'express'
import {
  listBanks,
  resolveAccount,
  savePayoutAccount,
  getPayoutAccount,
} from '../controllers/payout.controller'
import { authenticate, requireRole } from '../middleware/auth'

const router = Router()

router.use(authenticate, requireRole('agent', 'landlord'))
router.get('/banks', listBanks)
router.post('/resolve', resolveAccount)
router.post('/account', savePayoutAccount)
router.get('/account', getPayoutAccount)

export default router
