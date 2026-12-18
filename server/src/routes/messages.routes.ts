import { Router } from 'express'
import {
  getConversations, getConversation,
  startConversation, sendMessage, markRead,
} from '../controllers/messages.controller'
import { authenticate } from '../middleware/auth'

const router = Router()

router.get('/', authenticate, getConversations)
router.get('/:id', authenticate, getConversation)
router.post('/', authenticate, startConversation)
router.post('/:id/messages', authenticate, sendMessage)

router.patch('/:id/read', authenticate, markRead)

export default router
