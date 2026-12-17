import { Router } from 'express'
import {
  getListings, getListing, getOwnedListing, createListing,
  updateListing, deleteListing, getMyListings, confirmAvailability,
} from '../controllers/listings.controller'
import { authenticate, requireRole } from '../middleware/auth'

const router = Router()

router.get('/', getListings)
router.get('/mine', authenticate, requireRole('landlord', 'agent'), getMyListings)
router.get('/mine/:id', authenticate, requireRole('landlord', 'agent'), getOwnedListing)
router.get('/:id', getListing)
router.post('/', authenticate, requireRole('landlord', 'agent'), createListing)
router.patch('/:id/confirm-availability', authenticate, requireRole('landlord', 'agent'), confirmAvailability)
router.put('/:id', authenticate, requireRole('landlord', 'agent'), updateListing)
router.delete('/:id', authenticate, requireRole('landlord', 'agent'), deleteListing)

export default router
