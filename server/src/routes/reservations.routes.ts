import { Router } from 'express'
import {
  secureSpace,
  verifyReservation,
  confirmMoveIn,
  refundReservation,
  myReservations,
} from '../controllers/reservations.controller'
import { authenticate } from '../middleware/auth'

const router = Router()

router.post('/secure', authenticate, secureSpace)
router.get('/verify/:reference', authenticate, verifyReservation)
router.post('/:id/confirm', authenticate, confirmMoveIn)
router.post('/:id/refund', authenticate, refundReservation)
router.get('/mine', authenticate, myReservations)

export default router
