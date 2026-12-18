import { Router } from 'express'
import uploadController from './upload.controller.js'
import authenticate from '../../middleware/authenticate.js'
import requireRole from '../../middleware/requireRole.js'

const router = Router()

router.post(
  '/signature',
  authenticate,
  requireRole('developer'),
  uploadController.getSignature
)

export default router
