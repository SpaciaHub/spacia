import { Router } from 'express'
import { getListerProfile } from '../controllers/listers.controller'

const router = Router()

router.get('/:id', getListerProfile)

export default router
