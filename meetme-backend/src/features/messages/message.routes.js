import { Router } from 'express'
import messageController from './message.controller.js'
import authenticate from '../../middleware/authenticate.js'

const router = Router()

router.post(
  '/conversations',
  authenticate,
  messageController.startConversation
)

router.get(
  '/conversations',
  authenticate,
  messageController.getMyConversations
)

router.get(
  '/conversations/:conversationId',
  authenticate,
  messageController.getMessages
)

router.post(
  '/conversations/:conversationId',
  authenticate,
  messageController.sendMessage
)

export default router
