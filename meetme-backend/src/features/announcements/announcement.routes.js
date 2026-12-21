import { Router } from 'express'
import announcementController from
  './announcement.controller.js'
import authenticate from
  '../../middleware/authenticate.js'
import optionalAuth from
  '../../middleware/optionalAuth.js'
import requireRole from
  '../../middleware/requireRole.js'

const router = Router()

router.post(
  '/',
  authenticate,
  requireRole('investor'),
  announcementController.createAnnouncement
)

router.get(
  '/',
  optionalAuth,
  announcementController.listAnnouncements
)

router.get(
  '/:id',
  optionalAuth,
  announcementController.getAnnouncement
)

router.patch(
  '/:id',
  authenticate,
  requireRole('investor'),
  announcementController.updateAnnouncement
)

router.delete(
  '/:id',
  authenticate,
  requireRole('investor'),
  announcementController.deleteAnnouncement
)

router.get(
  '/investor/:userId',
  optionalAuth,
  announcementController.getInvestorAnnouncements
)

export default router
