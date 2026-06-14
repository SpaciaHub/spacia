import { Router } from 'express'
import {
  listBanks,
  resolveAccount,
  savePayoutAccount,
  getPayoutAccount,
} from '../controllers/payout.controller'
import { authenticate } from '../middleware/auth'

const router = Router()

router.get('/banks', authenticate, listBanks)
router.post('/resolve', authenticate, resolveAccount)
router.post('/account', authenticate, savePayoutAccount)
router.get('/account', authenticate, getPayoutAccount)

export default router
