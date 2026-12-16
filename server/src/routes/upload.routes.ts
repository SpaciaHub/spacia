import { Router } from 'express'
import { upload } from '../config/cloudinary'
import { uploadPhotos } from '../controllers/upload.controller'
import { authenticate, requireRole } from '../middleware/auth'

const router = Router()

router.post('/photos', authenticate, requireRole('landlord', 'agent', 'admin'), upload.array('photos', 20), uploadPhotos)

export default router
