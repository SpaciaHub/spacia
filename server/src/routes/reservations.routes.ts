import { Router } from 'express'
import {
  secureSpace,
  verifyReservation,
  confirmMoveIn,
  refundReservation,
  myReservations,
  receivedReservations,
  retryRefund,
  retryPayout,
} from '../controllers/reservations.controller'
import { authenticate } from '../middleware/auth'

const router = Router()

router.post('/secure', authenticate, secureSpace)
router.get('/verify/:reference', authenticate, verifyReservation)
router.post('/:id/confirm', authenticate, confirmMoveIn)
router.post('/:id/refund', authenticate, refundReservation)
router.post('/:id/retry-refund', authenticate, retryRefund)
router.post('/:id/retry-payout', authenticate, retryPayout)
router.get('/mine', authenticate, myReservations)
router.get('/received', authenticate, receivedReservations)

export default router
