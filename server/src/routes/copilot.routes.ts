import { Router } from 'express'
import { recommendListings } from '../controllers/copilot.controller'

const router = Router()

router.post('/recommend', recommendListings)

export default router
