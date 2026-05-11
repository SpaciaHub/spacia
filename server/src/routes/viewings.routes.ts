import { Router } from 'express'
import { requestViewing, getMyViewings, updateViewingStatus } from '../controllers/viewings.controller'
import { authenticate } from '../middleware/auth'

const router = Router()

router.post('/', authenticate, requestViewing)
router.get('/', authenticate, getMyViewings)
router.patch('/:id', authenticate, updateViewingStatus)

export default router
