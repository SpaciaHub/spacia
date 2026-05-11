import { Router } from 'express'
import { upload } from '../config/cloudinary'
import { uploadPhotos } from '../controllers/upload.controller'
import { authenticate } from '../middleware/auth'

const router = Router()

router.post('/photos', authenticate, upload.array('photos', 20), uploadPhotos)

export default router
