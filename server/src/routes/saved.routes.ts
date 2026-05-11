import { Router } from 'express'
import { getSaved, toggleSaved, getSavedIds } from '../controllers/saved.controller'
import { authenticate } from '../middleware/auth'

const router = Router()

router.get('/', authenticate, getSaved)
router.get('/ids', authenticate, getSavedIds)
router.post('/:id/toggle', authenticate, toggleSaved)

export default router
