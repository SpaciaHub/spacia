import { Router } from 'express'
import {
  getConversations, getConversation,
  startConversation, sendMessage,
} from '../controllers/messages.controller'
import { authenticate } from '../middleware/auth'

const router = Router()

router.get('/', authenticate, getConversations)
router.get('/:id', authenticate, getConversation)
router.post('/', authenticate, startConversation)
router.post('/:id/messages', authenticate, sendMessage)

export default router
