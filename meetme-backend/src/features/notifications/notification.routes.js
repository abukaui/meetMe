import { Router } from 'express'
import notificationController from './notification.controller.js'
import authenticate from '../../middleware/authenticate.js'

const router = Router()

router.get(
  '/',
  authenticate,
  notificationController.getMyNotifications
)

router.get(
  '/unread-count',
  authenticate,
  notificationController.getUnreadCount
)

router.patch(
  '/read-all',
  authenticate,
  notificationController.markAllAsRead
)

router.patch(
  '/:id',
  authenticate,
  notificationController.markAsRead
)

export default router
