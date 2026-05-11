import { Router } from 'express'
import { getListingReviews, createReview } from '../controllers/reviews.controller'
import { authenticate } from '../middleware/auth'

const router = Router({ mergeParams: true })

router.get('/', getListingReviews)
router.post('/', authenticate, createReview)

export default router
